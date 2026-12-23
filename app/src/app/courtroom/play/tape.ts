// The sound tapes of the Israel State Archives, on YouTube. The player is kept off screen, as in components/SessionAudio.tsx (the site
// owner's choice; YouTube's embed rules ask for a visible player), and is made ready on the entry page, so that the
// tap on "Enter" can start the sound.
/* eslint-disable @typescript-eslint/no-explicit-any */
let api: Promise<any> | null = null;
function loadYT(): Promise<any> {
  return (api ||= new Promise((resolve, reject) => {
    const w = window as any; if (w.YT?.Player) return resolve(w.YT);
    const prev = w.onYouTubeIframeAPIReady; w.onYouTubeIframeAPIReady = () => { prev?.(); resolve(w.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; reject(new Error('youtube')); }; document.head.appendChild(s);
  }));
}

export class TapeDeck {
  private p: any = null; private made: Promise<void> | null = null; private id = ''; private asked = 0; private state = -1; private vol = 100; private ready = 0;
  /** tapes that would not play */
  readonly bad = new Set<string>();
  constructor(private holder: HTMLElement) {}
  /** loads YouTube and an empty player */
  warm() {
    return (this.made ||= loadYT().then((YT) => new Promise<void>((ok) => {
      const el = document.createElement('div'); this.holder.replaceChildren(el);
      this.p = new YT.Player(el, { width: '200', height: '200', playerVars: { autoplay: 0, rel: 0, playsinline: 1 }, events: { onReady: () => { this.ready = performance.now(); this.p.setVolume?.(this.vol); ok(); }, onStateChange: (e: any) => { this.state = e.data; }, onError: () => { this.bad.add(this.id); } } });
    })).catch((e) => { this.made = null; throw e; }));
  }
  /** starts a tape at once, inside the tap that asked for it: phones refuse sound that starts later. Needs warm() to have finished */
  prime(id: string, t: number) {
    if (!this.p || !this.ready) return; this.id = id; this.asked = performance.now(); this.state = 3;
    try { this.p.loadVideoById({ videoId: id, startSeconds: t }); } catch { this.id = ''; }
  }
  /** plays a tape from a second; asking again for the place it is at changes nothing */
  async play(id: string, t: number, jump: boolean) {
    const same = this.id === id; this.id = id; if (!same || jump) { this.asked = performance.now(); this.state = 3; }
    try { await this.warm(); } catch { this.bad.add(id); return; }
    if (this.id !== id) return;
    if (this.asked < this.ready) this.asked = this.ready; // the wait counts from when YouTube is there, not from the tap
    if (!same) this.p.loadVideoById({ videoId: id, startSeconds: t }); else if (jump) { this.p.seekTo(t, true); this.p.playVideo(); } else if (this.state !== 1 && this.state !== 3) this.p.playVideo();
  }
  pause() { try { this.p?.pauseVideo?.(); } catch { /* not ready yet */ } }
  /** seconds, once the tape is really heard */
  get now(): number | null {
    // a jump inside what is already loaded may bring no "playing" event
    if (this.state === 3 && this.waiting > 900 && this.p?.getPlayerState?.() === 1 && (this.p.getVideoData?.()?.video_id ?? this.id) === this.id) this.state = 1;
    return this.state === 1 && this.p?.getCurrentTime ? this.p.getCurrentTime() : null;
  }
  /** milliseconds since the tape was asked for; loading YouTube itself is given up to half a minute more */
  get waiting() { return performance.now() - this.asked - (this.ready ? 0 : 30000); }
  get ended() { return this.state === 0; }
  rate(r: number) { try { this.p?.setPlaybackRate?.(r); } catch { /* not ready yet */ } }
  dispose() { try { this.p?.destroy?.(); } catch { /* already gone */ } this.p = null; }
}
