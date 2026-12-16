#!/usr/bin/env python3
"""Transcribe the Israel State Archives trial audio with OpenAI's gpt-transcribe.

Pipeline per tape:
  1. download  yt-dlp pulls the best audio stream from YouTube
  2. prepare   ffmpeg: mono, 16 kHz, optionally sped up (atempo, default 1.5x)
  3. split     ffmpeg silencedetect finds pauses; cut ~N-minute chunks at the
               pause nearest each boundary, so no word is cut in half
  4. send      all chunks go to gpt-transcribe in parallel (retries, cached)
  5. compile   chunk texts are stitched back in order. Every chunk knows its
               exact start on the original tape; inside a chunk each sentence
               gets an estimated time (by its share of the text, snapped to
               the nearest pause), since gpt-transcribe returns no timestamps
  6. write     <id>.json / .md / .srt per tape, plus session-NNN.md per session

Everything is cached under pipeline/work/isa-tx/<id>/ (manifest.json holds the
chunk index), so a re-run only does what is missing.

Usage
  export OPENAI_API_KEY=...            # needs: ffmpeg, yt-dlp (pip install yt-dlp)
  python pipeline/isa_transcribe.py --session 24            # all audio of session 24
  python pipeline/isa_transcribe.py tszifhIe6w0 OdHuccy5Lqo # chosen tapes
  python pipeline/isa_transcribe.py --file test.mp3 --id test   # a local file
Options
  --speed 1.5   --chunk 120 (seconds of original audio)   --workers 12
  --lang he     --keyword NAME (repeatable)   --cookies-from-browser chrome (if YouTube asks to sign in)
  --redo        ignore cached chunk transcripts
"""
import argparse, json, mimetypes, os, re, shutil, subprocess, sys, time, uuid
import urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / 'pipeline' / 'work' / 'isa-tx'
OUT = ROOT / 'datawork' / 'isa-audio' / 'transcripts'
INDEX = ROOT / 'datawork' / 'isa-audio' / 'index.json'
API = 'https://api.openai.com/v1/audio/transcriptions'
MODEL = 'gpt-transcribe'
# Names the model should listen for (court, counsel); witness names are added per session.
KEYWORDS = ['אייכמן', 'האוזנר', 'סרבציוס', 'לנדוי', 'הלוי', 'רווה', 'בך', 'אב בית הדין', 'היועץ המשפטי']
PROMPT = ('משפט אדולף אייכמן, בית המשפט המחוזי בירושלים, 1961. '
          'דוברים: אב בית הדין, השופטים, היועץ המשפטי גדעון האוזנר, ד"ר סרבציוס, עדים.')


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, text=True, **kw)


def hms(s, frac=False):
    s = max(0.0, float(s))
    h, m, x = int(s // 3600), int(s % 3600 // 60), s % 60
    return f'{h}:{m:02d}:{x:06.3f}'.replace('.', ',') if frac else (f'{h}:{m:02d}:{int(x):02d}' if h else f'{m}:{int(x):02d}')


def duration(path):
    return float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)]).stdout.strip())


# ---------- 1. download ----------
def download(vid, d, cookies=None):
    have = [p for p in d.glob('source.*') if p.suffix not in ('.part', '.ytdl')]
    if have:
        return have[0]
    ytdlp = [sys.executable, '-m', 'yt_dlp'] if _has_module('yt_dlp') else ['yt-dlp']
    cmd = ytdlp + ['-q', '--no-warnings', '--no-playlist', '-f', 'bestaudio/best', '-o', str(d / 'source.%(ext)s'),
                   f'https://www.youtube.com/watch?v={vid}']
    if cookies:
        cmd[len(ytdlp):len(ytdlp)] = ['--cookies-from-browser', cookies]
    log(f'  download {vid}')
    try:
        run(cmd)
    except subprocess.CalledProcessError as e:
        raise RuntimeError(f'yt-dlp failed for {vid}: {(e.stderr or e.stdout).strip()[-400:]}')
    return next(p for p in d.glob('source.*') if p.suffix not in ('.part', '.ytdl'))


def _has_module(name):
    try:
        __import__(name)
        return True
    except ImportError:
        return False


# ---------- 2. prepare ----------
def prepare(src, d, speed):
    out = d / f'prepared-{speed:g}x.mp3'
    if out.exists():
        return out
    tempo = []
    s = speed
    while s > 2.0:            # atempo takes 0.5..2.0 per stage
        tempo.append('atempo=2.0'); s /= 2.0
    if abs(s - 1.0) > 1e-6:
        tempo.append(f'atempo={s:g}')
    af = ['-af', ','.join(tempo)] if tempo else []
    log(f'  prepare {speed:g}x')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(src), '-vn', '-ac', '1', '-ar', '16000', *af,
         '-c:a', 'libmp3lame', '-b:a', '64k', str(out)])
    return out


# ---------- 3. split at pauses ----------
def silences(path, noise_db=-32, min_len=0.35):
    """Midpoints, starts and ends of pauses, in prepared-audio seconds."""
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af',
                          f'silencedetect=noise={noise_db}dB:d={min_len}', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    return [(a, b) for a, b in zip(starts, ends)]


def plan_chunks(total, pauses, chunk_p):
    """Cut near every chunk_p seconds, at the pause closest to the target."""
    mids = [(a + b) / 2 for a, b in pauses]
    cuts, last = [0.0], 0.0
    while total - last > chunk_p * 1.25:
        target = last + chunk_p
        near = [m for m in mids if target - 0.35 * chunk_p <= m <= target + 0.2 * chunk_p]
        cut = min(near, key=lambda m: abs(m - target)) if near else target
        cuts.append(cut)
        last = cut
    cuts.append(total)
    return [(cuts[i], cuts[i + 1]) for i in range(len(cuts) - 1)]


def cut_chunks(prepared, d, plan):
    cd = d / 'chunks'
    cd.mkdir(exist_ok=True)
    files = []
    for i, (a, b) in enumerate(plan):
        f = cd / f'{i:03d}.mp3'
        if not f.exists():
            run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', str(prepared),
                 '-c:a', 'libmp3lame', '-b:a', '64k', str(f)])
        files.append(f)
    return files


# ---------- 4. transcribe ----------
def _multipart(fields, file_field, path):
    b = uuid.uuid4().hex
    parts = []
    for k, v in fields:
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    mime = mimetypes.guess_type(path.name)[0] or 'audio/mpeg'
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{file_field}"; filename="{path.name}"\r\n'
                 f'Content-Type: {mime}\r\n\r\n'.encode() + path.read_bytes() + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    return b''.join(parts), f'multipart/form-data; boundary={b}'


def transcribe(path, lang, prompt, keywords, key, tries=6):
    fields = [('model', MODEL), ('response_format', 'json')]
    if lang:
        fields.append(('languages[]', lang))       # gpt-transcribe takes languages[], not language
    if prompt:
        fields.append(('prompt', prompt))
    fields += [('keywords[]', k) for k in keywords]
    body, ctype = _multipart(fields, 'file', path)
    for k in range(tries):
        req = urllib.request.Request(API, data=body, method='POST',
                                     headers={'Authorization': f'Bearer {key}', 'Content-Type': ctype})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='replace')[:300]
            if e.code in (429, 500, 502, 503, 504) and k < tries - 1:
                time.sleep(min(60, 2 ** k * 2)); continue
            raise RuntimeError(f'{path.name}: HTTP {e.code} {msg}')
        except (urllib.error.URLError, TimeoutError) as e:
            if k < tries - 1:
                time.sleep(min(60, 2 ** k * 2)); continue
            raise RuntimeError(f'{path.name}: {e}')


# ---------- 5. compile ----------
SENT = re.compile(r'[^.?!\n]+[.?!]*["״”’]?\s*|\n+')


def sentences(text):
    out = [s.strip() for s in SENT.findall(text or '')]
    return [s for s in out if s]


def place_sentences(text, a_p, b_p, pauses_p, speed):
    """Spread a chunk's sentences over its span, snapping each to a pause end."""
    ss = sentences(text)
    if not ss:
        return []
    total = sum(len(s) for s in ss) or 1
    span = b_p - a_p
    ends = [e for (_, e) in pauses_p if a_p < e < b_p]
    out, acc, prev = [], 0, a_p
    for i, s in enumerate(ss):
        t = a_p if i == 0 else a_p + span * acc / total
        if i and ends:
            near = min(ends, key=lambda e: abs(e - t))
            if abs(near - t) <= max(2.5, span * 0.04) and near > prev:
                t = near
        t = max(t, prev)
        out.append({'start': round(t * speed, 2), 'text': s, 'exact': i == 0})
        prev, acc = t, acc + len(s)
    for i, seg in enumerate(out):
        seg['end'] = out[i + 1]['start'] if i + 1 < len(out) else round(b_p * speed, 2)
    return out


def write_outputs(meta, segs, chunks):
    OUT.mkdir(parents=True, exist_ok=True)
    vid = meta['id']
    (OUT / f'{vid}.json').write_text(json.dumps({**meta, 'chunks': chunks, 'segments': segs}, ensure_ascii=False, indent=1))
    url = f'https://youtu.be/{vid}' if meta.get('youtube') else None
    lines = [f'# {meta.get("title") or vid}', '']
    if url:
        lines.append(f'YouTube: {url}  ')
    lines += [f'Model: {MODEL} · speed {meta["speed"]:g}x · {len(chunks)} chunks · length {hms(meta["duration"])}  ',
              'Times in **bold** are exact chunk starts; the others are estimated (± a few seconds).', '']
    for s in segs:
        t = hms(s['start'])
        stamp = f'[{t}]({url}?t={int(s["start"])})' if url else t
        lines.append(f'{"**" + stamp + "**" if s["exact"] else stamp} {s["text"]}  ')
    (OUT / f'{vid}.md').write_text('\n'.join(lines) + '\n')
    srt = []
    for i, s in enumerate(segs, 1):
        srt += [str(i), f'{hms(s["start"], True)} --> {hms(s["end"], True)}', s['text'], '']
    (OUT / f'{vid}.srt').write_text('\n'.join(srt))


def process(vid, args, key, src_file=None, title=None):
    d = WORK / vid
    d.mkdir(parents=True, exist_ok=True)
    man_path = d / 'manifest.json'
    man = json.loads(man_path.read_text()) if man_path.exists() else {}
    log(f'== {vid} {title or ""}')

    src = Path(src_file) if src_file else download(vid, d, args.cookies_from_browser)
    prepared = prepare(src, d, args.speed)
    total_p = duration(prepared)
    pauses = silences(prepared)
    chunk_p = args.chunk / args.speed
    plan = plan_chunks(total_p, pauses, chunk_p)
    if man.get('plan') != [[round(a, 3), round(b, 3)] for a, b in plan] or man.get('speed') != args.speed:
        shutil.rmtree(d / 'chunks', ignore_errors=True)       # plan changed: re-cut
        man = {}
    files = cut_chunks(prepared, d, plan)
    man.update({'id': vid, 'title': title, 'speed': args.speed, 'model': MODEL,
                'plan': [[round(a, 3), round(b, 3)] for a, b in plan]})
    man.setdefault('done', {})
    log(f'  {len(plan)} chunks of ~{args.chunk}s, {len(pauses)} pauses found')

    todo = [i for i in range(len(files)) if args.redo or str(i) not in man['done']]
    usage = 0.0
    with ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = {ex.submit(transcribe, files[i], args.lang, args.prompt, args.keywords, key): i for i in todo}
        for n, f in enumerate(as_completed(futs), 1):
            i = futs[f]
            r = f.result()
            man['done'][str(i)] = {'text': r.get('text', ''), 'usage': r.get('usage')}
            usage += (r.get('usage') or {}).get('seconds', 0) or 0
            man_path.write_text(json.dumps(man, ensure_ascii=False, indent=1))
            log(f'  chunk {i:03d} done ({n}/{len(todo)})')
    man_path.write_text(json.dumps(man, ensure_ascii=False, indent=1))

    segs, chunks = [], []
    for i, (a, b) in enumerate(plan):
        text = man['done'][str(i)]['text']
        chunks.append({'i': i, 'start': round(a * args.speed, 2), 'end': round(b * args.speed, 2), 'text': text})
        segs += place_sentences(text, a, b, pauses, args.speed)
    billed = sum(((c.get('usage') or {}).get('seconds') or 0) for c in man['done'].values())
    meta = {'id': vid, 'title': title, 'youtube': src_file is None, 'model': MODEL, 'speed': args.speed,
            'duration': round(total_p * args.speed, 1), 'billedSeconds': round(billed, 1)}
    write_outputs(meta, segs, chunks)
    log(f'  wrote {OUT / (vid + ".md")}  (billed {billed / 60:.1f} min of audio)')
    return meta


def session_witnesses(n):
    idx = json.loads(INDEX.read_text())
    out = []
    for w in (idx.get('witnesses') or {}).values():
        if n in (w.get('sessions') or []) and w.get('he'):
            out.append(w['he'])
    return out


def session_tapes(n):
    idx = json.loads(INDEX.read_text())
    rows = [r for r in idx['recordings'] if r.get('media') == 'audio' and r.get('category') == 'trial'
            and (r.get('session') == n or n in (r.get('sessions') or []))]
    rows.sort(key=lambda r: (r.get('itemCode') or 'zzz', r.get('uploadOrder') or 0))
    return [(r['id'], r.get('title')) for r in rows]


def write_session(n, metas):
    lines = [f'# Session {n}: audio transcript', '',
             f'{len(metas)} tapes in archive order. Model {MODEL}. Times are positions on each tape.', '']
    for m in metas:
        body = (OUT / f'{m["id"]}.md').read_text().split('\n')
        lines += [f'## {m.get("title") or m["id"]}', ''] + [l for l in body[1:] if l.strip()] + ['']
    p = OUT / f'session-{n:03d}.md'
    p.write_text('\n'.join(lines))
    log(f'session file: {p}')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('ids', nargs='*', help='YouTube ids or urls')
    ap.add_argument('--session', type=int, help='all audio tapes of this session (from index.json)')
    ap.add_argument('--file', help='a local audio file instead of YouTube')
    ap.add_argument('--id', help='name for --file')
    ap.add_argument('--speed', type=float, default=1.5)
    ap.add_argument('--chunk', type=float, default=120, help='chunk length in seconds of original audio')
    ap.add_argument('--workers', type=int, default=12)
    ap.add_argument('--lang', default='he')
    ap.add_argument('--prompt', default=PROMPT)
    ap.add_argument('--keyword', action='append', default=[], help='extra name to listen for (repeatable)')
    ap.add_argument('--cookies-from-browser', help='e.g. chrome, safari, firefox')
    ap.add_argument('--redo', action='store_true')
    args = ap.parse_args()

    key = os.environ.get('OPENAI_API_KEY')
    if not key:
        sys.exit('Set OPENAI_API_KEY first.')
    for tool in ('ffmpeg', 'ffprobe'):
        if not shutil.which(tool):
            sys.exit(f'{tool} is not installed (brew install ffmpeg).')

    args.keywords = KEYWORDS + args.keyword
    if args.session:
        args.keywords += session_witnesses(args.session)
    args.keywords = list(dict.fromkeys(args.keywords))[:50]
    if args.file:
        process(args.id or Path(args.file).stem, args, key, src_file=args.file, title=args.id)
        return
    jobs = []
    if args.session:
        jobs += session_tapes(args.session)
        log(f'session {args.session}: {len(jobs)} audio tapes')
    for x in args.ids:
        m = re.search(r'(?:v=|youtu\.be/)([\w-]{11})', x)
        jobs.append((m.group(1) if m else x, None))
    if not jobs:
        ap.error('give ids, --session or --file')
    metas, failed = [], []
    for vid, title in jobs:
        try:
            metas.append(process(vid, args, key, title=title))
        except Exception as e:                  # keep going; report at the end
            log(f'  FAILED {vid}: {e}')
            failed.append(vid)
    if args.session and metas:
        write_session(args.session, metas)
    total = sum(m['billedSeconds'] for m in metas)
    log(f'done: {len(metas)} tapes, {total / 60:.1f} billed min' + (f'; failed: {failed}' if failed else ''))
    if failed:
        sys.exit(1)


if __name__ == '__main__':
    main()
