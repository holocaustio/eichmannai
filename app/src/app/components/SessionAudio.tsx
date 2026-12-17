'use client';

// The courtroom sound recordings of a session (Israel State Archives, on YouTube), as an audio
// player: our own controls, the YouTube player kept off screen to play the sound (by the site
// owner's choice; YouTube's embed rules ask for a visible player), and a link to the tape on
// YouTube. Nothing loads until the reader presses play.
import { useEffect, useMemo, useRef, useState } from 'react';
import AudioWave from './AudioWave';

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

/** How many archive tapes these sessions have (0 until the list has loaded). */
export function useTapeCount(sessions: number[]) {
  const [data, setData] = useState<AudioData | null>(null);
  useEffect(() => { loadData().then(setData).catch(() => {}); }, []);
  return data ? sessions.reduce((a, s) => a + (data.sessions[String(s)]?.length || 0), 0) : 0;
}

export default function SessionAudio({ sessions, witnessId }: { sessions: number[]; witnessId?: string }) {
  const [data, setData] = useState<AudioData | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState(1);
  const [err, setErr] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const list = useRef<HTMLOListElement>(null);
  const live = useRef({ cur: 0, rate: 1, rows: [] as Row[], state: 'idle' as string });
  const ready = useRef(false);                 // the YouTube player exists and answered onReady
  const loaded = useRef<string | null>(null);  // the tape the player holds
  const pending = useRef<{ i: number; at: number } | null>(null);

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
  live.current = { ...live.current, cur, rate, rows, state };

  // the clock: only read the player once it is really playing the tape we asked for
  useEffect(() => {
    if (state !== 'playing' && state !== 'paused') return;
    const iv = setInterval(() => {
      const p = player.current;
      if (!p?.getCurrentTime || live.current.state === 'loading') return;
      setT(p.getCurrentTime() || 0);
      const d = p.getDuration?.();
      if (d) setDur(d);
    }, 400);
    return () => clearInterval(iv);
  }, [state]);
  useEffect(() => () => { try { player.current?.destroy(); } catch {} }, []);
  // a tape that takes long to start: say so, and point to YouTube
  useEffect(() => {
    if (state !== 'loading') return;
    const k = setTimeout(() => setSlow(true), 12000);
    return () => { clearTimeout(k); setSlow(false); };
  }, [state, cur]);
  useEffect(() => {
    const ol = list.current, li = ol?.querySelector<HTMLElement>('[data-cur]');
    if (ol && li) ol.scrollTop = li.offsetTop - ol.offsetTop - 4;
  }, [cur, rows.length]);

  // make the player ahead of time, as soon as the card is on screen, with the first tape cued,
  // so pressing play starts at once
  async function warm() {
    if (player.current || !live.current.rows.length) return;
    player.current = {};                        // claim it: warm() runs once
    const YT = await loadYT();
    const el = document.createElement('div');
    holder.current?.replaceChildren(el);
    const row = live.current.rows[live.current.cur];
    loaded.current = row.id;
    player.current = new YT.Player(el, {
      width: '100%', height: '100%', videoId: row.id,
      playerVars: { autoplay: 0, rel: 0, playsinline: 1, modestbranding: 1 },
      events: {
        onReady: (e: any) => {
          ready.current = true;
          e.target.setPlaybackRate(live.current.rate);
          const go = pending.current;
          pending.current = null;
          if (go) start(go.i, go.at);
        },
        onStateChange: (e: any) => {
          if (e.data === 1) setState('playing');
          else if (e.data === 2) { if (live.current.state !== 'loading') setState('paused'); }
          else if (e.data === 0) {           // tape ended: go on to the next one
            const n = live.current.cur + 1;
            if (n < live.current.rows.length) play(n); else setState('paused');
          }
        },
        onError: () => { setErr('This tape cannot play here. Use “Open on YouTube”.'); setState('paused'); },
      },
    });
  }
  useEffect(() => {
    if (!rows.length || !root.current) return;
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); warm(); } }, { rootMargin: '200px' });
    io.observe(root.current);
    return () => io.disconnect();
  }, [rows.length]); // eslint-disable-line react-hooks/exhaustive-deps

  function start(i: number, at: number) {
    const p = player.current, row = live.current.rows[i];
    if (loaded.current === row.id && at === 0 && p.getPlayerState?.() !== 0) p.playVideo();
    else { loaded.current = row.id; p.loadVideoById({ videoId: row.id, startSeconds: at }); }
    p.setPlaybackRate?.(live.current.rate);
  }

  function play(i: number, at = 0) {
    const row = live.current.rows[i];
    if (!row) return;
    setPicked(i); setErr(null); setT(at); setDur(row.dur || 0);
    setState('loading'); live.current.state = 'loading';
    if (ready.current) start(i, at);
    else { pending.current = { i, at }; warm(); }
  }

  const toggle = () => {
    if (state === 'idle' || state === 'loading' && !ready.current) return play(cur);
    const p = player.current;
    if (state === 'playing') p.pauseVideo(); else { p.playVideo(); if (state === 'paused') setState('loading'); }
  };
  const seek = (to: number) => {
    if (!ready.current || state === 'idle') return;
    const d = dur || rows[cur]?.dur || 0;
    to = Math.max(0, d ? Math.min(to, d - 1) : to);
    player.current.seekTo(to, true); setT(to);
  };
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

  // the player stays on the page (it is what plays the sound) but is never shown
  const hidden = <div ref={holder} aria-hidden className="fixed w-[200px] h-[200px] -left-[10000px] top-0 overflow-hidden pointer-events-none [&>iframe]:w-full [&>iframe]:h-full" />;

  const controls = (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1">
        <button className={iconBtn} onClick={() => play(cur - 1)} disabled={cur === 0} aria-label="Previous tape">
          <svg aria-hidden viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M6 6h2v12H6zM9.5 12 18 6v12z" /></svg>
        </button>
        <button className={iconBtn} onClick={() => seek(t - 15)} disabled={state === 'idle' || state === 'loading'} aria-label="Back 15 seconds">
          <span className="text-xs font-semibold">−15</span>
        </button>
        <button onClick={toggle} aria-label={state === 'loading' ? 'Loading' : playing ? 'Pause' : 'Play'} className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-brass text-stone-950 hover:bg-brass-soft">
          {state === 'loading'
            ? <span aria-hidden className="w-5 h-5 rounded-full border-2 border-stone-950/30 border-t-stone-950 animate-spin" />
            : playing
            ? <svg aria-hidden viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
            : <svg aria-hidden viewBox="0 0 24 24" className="w-6 h-6 ml-0.5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>}
        </button>
        <button className={iconBtn} onClick={() => seek(t + 15)} disabled={state === 'idle' || state === 'loading'} aria-label="Forward 15 seconds">
          <span className="text-xs font-semibold">+15</span>
        </button>
        <button className={iconBtn} onClick={() => play(cur + 1)} disabled={cur >= rows.length - 1} aria-label="Next tape">
          <svg aria-hidden viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z" /></svg>
        </button>
        <button onClick={cycleRate} className="ml-auto min-w-11 h-9 px-2 rounded-lg border border-stone-700 text-xs text-stone-300 hover:border-brass" aria-label="Playback speed">{rate}×</button>
      </div>
      <input type="range" min={0} max={Math.max(1, dur || row.dur || 1)} step={1} value={Math.min(t, dur || row.dur || 0)}
        onChange={(e) => seek(Number(e.target.value))} disabled={state === 'idle' || state === 'loading'} aria-label="Position in tape"
        className="mt-2 w-full accent-[#d9bb6c] h-6 cursor-pointer disabled:cursor-default" />
      <div className="flex justify-between text-xs tabular-nums text-stone-500">
        <span>{fmt(t)}</span><span className={state === 'loading' ? 'text-brass' : ''}>{state === 'loading' ? `Loading tape ${cur + 1}…` : `Tape ${cur + 1} of ${rows.length}`}</span><span>{fmt(dur || row.dur || 0)}</span>
      </div>
    </div>
  );

  return (
    <div ref={root} id="audio" className="relative scroll-mt-24 bg-stone-900 border border-stone-800 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h3 className="text-xs text-stone-500 uppercase tracking-wider mb-1">Courtroom audio</h3>
          <p className="text-xs text-stone-500">
        {multi ? `Sessions ${[...new Set(rows.map((r) => r.session))].join(', ')}` : `Session ${rows[0].session}`} · {rows.length} {rows.length === 1 ? 'tape' : 'tapes'} · {fmt(total)}
          </p>
        </div>
      </div>
      <div className="mb-3"><AudioWave mode={state} /></div>
      {hidden}
      {controls}
      {err && <p className="mt-2 text-sm text-stone-400">{err}</p>}
      {!err && slow && state === 'loading' && <p className="mt-2 text-sm text-stone-400">Still loading. YouTube can be slow to start a long tape; you can also use “Open on YouTube”.</p>}
      <ol ref={list} className="mt-3 space-y-1 max-h-48 overflow-y-auto overscroll-contain pr-1 -mr-1 [scrollbar-width:thin]">
        {rows.map((r, i) => {
          const tg = tag(r.id);
          const on = i === cur;
          return (
            <li key={r.id + r.session} data-cur={on || undefined}>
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
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-stone-500">
        <span>Sound recordings from the <a href="https://www.youtube.com/@israelarchive" target="_blank" rel="noopener noreferrer" className="text-stone-400 hover:text-brass underline-offset-2 hover:underline">Israel State Archives</a></span>
        <a href={`https://www.youtube.com/watch?v=${row.id}${t > 5 ? `&t=${Math.floor(t)}s` : ''}`} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-stone-700 px-2.5 py-1.5 text-stone-300 hover:border-brass hover:text-brass">Open on YouTube ↗</a>
      </div>
    </div>
  );
}
