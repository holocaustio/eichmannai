'use client';

// A decorative wave for the audio player: a flat line until the tape is really playing, then it
// moves (slower and calmer for readers who ask their device to reduce motion). The sound itself is inside YouTube's player, which a page
// cannot read, so this is not the tape's real waveform.
import { useEffect, useRef } from 'react';

export default function AudioWave({ mode }: { mode: 'idle' | 'loading' | 'playing' | 'paused' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(mode);
  useEffect(() => { modeRef.current = mode; }, [mode]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pace = calm ? 0.4 : 1;
    let raf = 0, amp = 0, t = 0, last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = window.devicePixelRatio || 1;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const m = modeRef.current;
      // speech-like loudness: a slow swell with quick syllable flutter
      const target = m === 'playing' ? (calm ? 0.6 : 1) * (0.55 + 0.3 * Math.sin(t * 0.9) * Math.sin(t * 2.3) + 0.15 * Math.sin(t * 7.1))
        : 0;
      amp += (target - amp) * Math.min(1, dt * 6);
      if (m === 'playing') t += dt * pace;

      const mid = h / 2;
      const layers = [
        { f: 1.6, s: 1.9, a: 1, alpha: 0.95, lw: 2 },
        { f: 2.7, s: -2.6, a: 0.6, alpha: 0.45, lw: 1.5 },
        { f: 4.3, s: 3.4, a: 0.35, alpha: 0.3, lw: 1 },
      ];
      for (const L of layers) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const u = x / w;
          const edge = Math.sin(Math.PI * u);           // taper to the ends
          const y = mid + Math.sin(u * Math.PI * 2 * L.f + t * L.s) * Math.sin(u * Math.PI * 3.1 - t * 0.7) * amp * L.a * edge * (h / 2 - 2);
          if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = `rgba(217, 187, 108, ${L.alpha})`;
        ctx.lineWidth = L.lw;
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} aria-hidden className="block w-full h-12" />;
}
