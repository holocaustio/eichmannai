'use client';

// The player's voice indicator: five rounded bars in a soft circle. Still while idle, loading or
// paused; the bars move like a voice once the tape is really playing. (Decorative: the sound is
// inside YouTube's player, which a page cannot read.)
const BARS = [
  { h: 8, d: '0.9s', delay: '-0.2s' },
  { h: 14, d: '0.7s', delay: '-0.5s' },
  { h: 22, d: '0.8s', delay: '-0.1s' },
  { h: 14, d: '0.65s', delay: '-0.35s' },
  { h: 8, d: '0.95s', delay: '-0.6s' },
];

export default function AudioWave({ mode }: { mode: 'idle' | 'loading' | 'playing' | 'paused' }) {
  const on = mode === 'playing';
  return (
    <span aria-hidden className={`inline-flex items-center justify-center gap-[3px] w-11 h-11 rounded-full shrink-0 transition-colors ${on ? 'bg-brass/15' : 'bg-stone-800/70'}`}>
      {BARS.map((b, i) => (
        <span
          key={i}
          className={`voice-bar w-[3px] rounded-full ${on ? 'bg-brass voice-bar-on' : 'bg-stone-300'}`}
          style={{ height: b.h, animationDuration: b.d, animationDelay: b.delay }}
        />
      ))}
    </span>
  );
}
