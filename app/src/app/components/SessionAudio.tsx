'use client';

// The courtroom sound recordings of a session (Israel State Archives, on YouTube), with our own
// audio controls. YouTube's terms do not allow a hidden player, so a small window (min 200px high)
// shows the tape's still image while it plays; nothing loads until the reader presses play.
import { useEffect, useMemo, useRef, useState } from 'react';

type Tape = { id: string; title: string; dur: number | null; part: string[] | null };
type AudioData = { sessions: Record<string, Tape[]>; witnesses: Record<string, { named: string[]; likely: string[] }> };
type Row = Tape & { session: number };

/* eslint-disable @typescript-eslint/no-explicit-any */
let ytReady: Promise<any> | null = null;
function loadYT(): Promise<any> {
  if (ytReady) return ytReady;
  ytReady = new Promise((resolve) => {
    const w = window as any;
    if (w.YT?.Player) return resolve(w.YT);
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { prev?.(); resolve(w.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  });
  return ytReady;
}

let cache: Promise<AudioData> | null = null;
const loadData = () => (cache ||= fetch('/data/session-audio.json?v=1').then((r) => r.json()));

const fmt = (s: number) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
};
const RATES = [1, 1.25, 1.5, 2];

export default function SessionAudio({ sessions, witnessId, wide = false }: { sessions: number[]; witnessId?: string; wide?: boolean }) {
  const [data, setData] = useState<AudioData | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState(1);
  const [err, setErr] = useState<string | null>(null);
  const holder = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const live = useRef({ cur: 0, rate: 1, rows: [] as Row[] });

  useEffect(() => { loadData().then(setData).catch(() => {}); }, []);

  const rows: Row[] = useMemo(
    () => (data ? sessions.flatMap((s) => (data.sessions[String(s)] || []).map((x) => ({ ...x, session: s }))) : []),
    [data, sessions],
  );
  const mark = witnessId && data?.witnesses[witnessId];
  const tag = (id: string) => (mark && mark.named.includes(id) ? 'named' : mark && mark.likely.includes(id) ? 'likely' : null);
  // start on the tape that names the witness, else the likely one, else the first
  const first = useMemo(() => {
    const i = rows.findIndex((r) => tag(r.id) === 'named');
    const j = rows.findIndex((r) => tag(r.id) === 'likely');
    return i >= 0 ? i : j >= 0 ? j : 0;
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = picked ?? first;
  live.current = { cur, rate, rows };

  useEffect(() => {
    if (state === 'idle') return;
    const iv = setInterval(() => {
      const p = player.current;
      if (!p?.getCurrentTime) return;
      setT(p.getCurrentTime() || 0);
      setDur(p.getDuration?.() || 0);
    }, 500);
    return () => clearInterval(iv);
  }, [state]);
  useEffect(() => () => { try { player.current?.destroy(); } catch {} }, []);

  async function play(i: number, at = 0) {
    const row = live.current.rows[i];
    if (!row) return;
    setPicked(i); setErr(null); setT(at); setDur(row.dur || 0);
    if (player.current?.loadVideoById) { player.current.loadVideoById({ videoId: row.id, startSeconds: at }); return; }
    setState('loading');
    const YT = await loadYT();
    const el = document.createElement('div');
    holder.current?.replaceChildren(el);
    player.current = new YT.Player(el, {
      width: '100%', height: '100%', videoId: row.id,
      playerVars: { autoplay: 1, start: Math.floor(at), rel: 0, playsinline: 1, modestbranding: 1 },
      events: {
        onReady: (e: any) => { e.target.setPlaybackRate(live.current.rate); e.target.playVideo(); },
        onStateChange: (e: any) => {
          if (e.data === 1) setState('playing');
          else if (e.data === 2) setState('paused');
          else if (e.data === 0) {           // tape ended: go on to the next one
            const n = live.current.cur + 1;
            if (n < live.current.rows.length) play(n); else setState('paused');
          }
        },
        onError: () => { setErr('This tape cannot play here.'); setState('paused'); },
      },
    });
  }

  const toggle = () => {
    const p = player.current;
    if (!p?.getPlayerState) return play(cur);
    if (p.getPlayerState() === 1) p.pauseVideo(); else p.playVideo();
  };
  const seek = (to: number) => { player.current?.seekTo?.(Math.max(0, to), true); setT(to); };
  const cycleRate = () => {
    const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(r); player.current?.setPlaybackRate?.(r);
  };

  if (!rows.length) return null;
  const row = rows[cur] || rows[0];
  const total = rows.reduce((a, r) => a + (r.dur || 0), 0);
  const multi = new Set(rows.map((r) => r.session)).size > 1;
  const playing = state === 'playing';
  const iconBtn = 'inline-flex items-center justify-center w-11 h-11 rounded-full text-stone-300 hover:text-brass hover:bg-stone-800 disabled:opacity-30 disabled:hover:bg-transparent';

  const screen = (
    <div className={`relative overflow-hidden rounded-lg bg-stone-950 ${wide ? 'w-full sm:w-72 shrink-0' : 'w-full'} h-[200px]`}>
      <div ref={holder} className="absolute inset-0 [&>iframe]:w-full [&>iframe]:h-full" />
      {state === 'idle' && (
        <button onClick={() => play(cur)} className="group absolute inset-0 flex flex-col items-center justify-center gap-3 text-stone-200">
          <span className="absolute inset-0 bg-cover bg-center opacity-25 grayscale" style={{ backgroundImage: 'url(/herobg.jpg)' }} />
          <span className="relative flex items-center justify-center w-16 h-16 rounded-full bg-brass text-stone-950 shadow-lg group-hover:scale-105 transition-transform">
            <svg aria-hidden viewBox="0 0 24 24" className="w-7 h-7 ml-1" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          </span>
          <span className="relative text-sm">Listen to the courtroom</span>
        </button>
      )}
      {err && <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-stone-300 bg-stone-950">{err} <a className="ml-1 text-brass underline" href={`https://www.youtube.com/watch?v=${row.id}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a></div>}
    </div>
  );

  const controls = (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1">
        <button className={iconBtn} onClick={() => play(cur - 1)} disabled={cur === 0} aria-label="Previous tape">
          <svg aria-hidden viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M6 6h2v12H6zM9.5 12 18 6v12z" /></svg>
        </button>
        <button className={iconBtn} onClick={() => seek(t - 15)} disabled={state === 'idle'} aria-label="Back 15 seconds">
          <span className="text-xs font-semibold">−15</span>
        </button>
        <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-brass text-stone-950 hover:bg-brass-soft">
          {playing
            ? <svg aria-hidden viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
            : <svg aria-hidden viewBox="0 0 24 24" className="w-6 h-6 ml-0.5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>}
        </button>
        <button className={iconBtn} onClick={() => seek(t + 15)} disabled={state === 'idle'} aria-label="Forward 15 seconds">
          <span className="text-xs font-semibold">+15</span>
        </button>
        <button className={iconBtn} onClick={() => play(cur + 1)} disabled={cur >= rows.length - 1} aria-label="Next tape">
          <svg aria-hidden viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z" /></svg>
        </button>
        <button onClick={cycleRate} className="ml-auto min-w-11 h-9 px-2 rounded-lg border border-stone-700 text-xs text-stone-300 hover:border-brass" aria-label="Playback speed">{rate}×</button>
      </div>
      <input type="range" min={0} max={Math.max(1, dur || row.dur || 1)} step={1} value={Math.min(t, dur || row.dur || 0)}
        onChange={(e) => seek(Number(e.target.value))} disabled={state === 'idle'} aria-label="Position in tape"
        className="mt-2 w-full accent-[#d9bb6c] h-6 cursor-pointer disabled:cursor-default" />
      <div className="flex justify-between text-xs tabular-nums text-stone-500">
        <span>{fmt(t)}</span><span>Tape {cur + 1} of {rows.length}</span><span>{fmt(dur || row.dur || 0)}</span>
      </div>
    </div>
  );

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4">
      <h3 className="text-xs text-stone-500 uppercase tracking-wider mb-1">Courtroom audio</h3>
      <p className="text-xs text-stone-500 mb-3">
        {multi ? `Sessions ${[...new Set(rows.map((r) => r.session))].join(', ')}` : `Session ${rows[0].session}`} · {rows.length} {rows.length === 1 ? 'tape' : 'tapes'} · {fmt(total)}
      </p>
      <div className={wide ? 'flex flex-col sm:flex-row gap-4 sm:items-center' : 'space-y-3'}>
        {screen}
        {controls}
      </div>
      <ol className="mt-3 space-y-1">
        {rows.map((r, i) => {
          const tg = tag(r.id);
          const on = i === cur;
          return (
            <li key={r.id + r.session}>
              <button onClick={() => play(i)} className={`w-full text-left rounded-lg px-2.5 py-2 min-h-11 border transition-colors ${on ? 'border-brass/60 bg-stone-800/60' : 'border-transparent hover:bg-stone-800/40'}`}>
                <span className="flex items-center gap-2 text-sm">
                  <span className={`whitespace-nowrap ${on ? 'text-brass' : 'text-stone-300'}`}>{multi ? `S${r.session} · ` : ''}Tape {i + 1}</span>
                  <span className="text-xs text-stone-500 tabular-nums whitespace-nowrap truncate">{fmt(r.dur || 0)}{r.part?.length ? ` · ${r.part.join(' / ')}` : ''}</span>
                  {tg && <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] ${tg === 'named' ? 'bg-brass/20 text-brass' : 'border border-stone-700 text-stone-400'}`}>{tg === 'named' ? 'Testimony here' : 'Likely here'}</span>}
                </span>
                <span className="block mt-0.5 text-xs text-stone-500 truncate font-hebrew" dir="rtl" lang="he">{r.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-stone-500">
        Sound recordings of the trial from the <a href="https://www.youtube.com/@israelarchive" target="_blank" rel="noopener noreferrer" className="text-stone-400 hover:text-brass underline-offset-2 hover:underline">Israel State Archives</a>
        {' · '}<a href={`https://www.youtube.com/watch?v=${row.id}`} target="_blank" rel="noopener noreferrer" className="text-stone-400 hover:text-brass underline-offset-2 hover:underline">this tape on YouTube</a>
      </p>
    </div>
  );
}
