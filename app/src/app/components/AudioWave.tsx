'use client';

// The player's sound wave: a row of thin bars, centred on a line. A dim, still silhouette while
// idle, loading or paused; once the tape is really playing the bars turn gold and move like
// speech. (Decorative: the sound is inside YouTube's player, which a page cannot read.)
const N = 44;
// a fixed, speech-like profile: louder in phrases, quieter between them
const BARS = Array.from({ length: N }, (_, i) => {
  const u = i / (N - 1);
  const phrase = 0.55 + 0.45 * Math.abs(Math.sin(u * Math.PI * 2.6 + 0.4));
  const jitter = 0.35 + 0.65 * Math.abs(Math.sin(i * 12.9898) * 0.5 + Math.sin(i * 4.1414) * 0.5);
  const h = Math.max(0.12, phrase * jitter);
  return { h, d: (0.55 + ((i * 37) % 9) * 0.07).toFixed(2) + 's', delay: (-((i * 53) % 11) * 0.09).toFixed(2) + 's' };
});

export default function AudioWave({ mode }: { mode: 'idle' | 'loading' | 'playing' | 'paused' }) {
  const on = mode === 'playing';
  return (
    <div aria-hidden className="flex items-center justify-between h-12 w-full">
      {BARS.map((b, i) => (
        <span
          key={i}
          className={`voice-bar w-[3px] rounded-full transition-colors duration-300 ${on ? 'bg-brass voice-bar-on' : 'bg-stone-600'}`}
          style={{ height: `${Math.round(b.h * 100)}%`, animationDuration: b.d, animationDelay: b.delay }}
        />
      ))}
    </div>
  );
}
