const D = {
  list: 'M4 6h16M4 12h16M4 18h10', people: 'M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11Zm-6 8c.4-3.4 2.8-5.2 6-5.2s5.600 1.800 6 5.200M16 11a2.600 2.600 0 1 0-.6-5.100M17.500 14c2 .5 3.200 2.100 3.500 5',
  ask: 'M4 5h16v11h-9l-4.500 4v-4H4ZM9.800 8.700c.2-1 1-1.600 2.200-1.600 1.300 0 2.200.7 2.200 1.800 0 1.500-2.200 1.500-2.200 2.900M12 13.900v.1', text: 'M5 4h14v16H5ZM8.500 8.500h7M8.500 12h7M8.500 15.500h4.500',
  tune: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', close: 'M6 6l12 12M18 6 6 18', back: 'M10 6 4 12l6 6M4 12h16',
  prev: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', play: 'M8 5.500v13l10.500-6.500Z', pause: 'M8.500 5.500v13M15.500 5.500v13', sound: 'M4 10v4h3.500l4.500 4V6l-4.500 4ZM15.500 9.200a4 4 0 0 1 0 5.600M18 6.800a7.400 7.400 0 0 1 0 10.400', mute: 'M4 10v4h3.500l4.500 4V6l-4.500 4ZM16 9.500l5 5M21 9.500l-5 5',
};
export function Icon({ name }: { name: keyof typeof D }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'pause' ? 3 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={D[name]} /></svg>;
}
