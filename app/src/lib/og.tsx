// Link-preview cover images (1200x630), drawn on request with next/og: a witness card with the
// portrait and the name in English and Hebrew, and a session card.
import { ImageResponse } from 'next/og';
import { getCloudflareContext } from '@opennextjs/cloudflare';

const W = 1200, H = 630;
const BG = '#100e0c', INK = '#ece7dd', MUTE = '#a39b8e', BRASS = '#d9bb6c';

async function asset(path: string): Promise<ArrayBuffer | null> {
  try {
    const { env } = getCloudflareContext() as unknown as { env: { ASSETS?: { fetch: (u: string) => Promise<Response> } } };
    const r = env.ASSETS ? await env.ASSETS.fetch(`https://assets.local${path}`) : null;
    return r && r.ok ? await r.arrayBuffer() : null;
  } catch {
    return null;
  }
}

function dataUrl(buf: ArrayBuffer, type: string) {
  let s = '';
  const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(s)}`;
}

// the image renderer lays text out left to right; a Hebrew-only line is reversed so it reads right
const rtl = (s: string) => (/[֐-׿]/.test(s) && !/[A-Za-z0-9]/.test(s) ? [...s].reverse().join('') : s);

async function fonts() {
  const [b, r] = await Promise.all([asset('/fonts/FrankRuhlLibre-700.ttf'), asset('/fonts/FrankRuhlLibre-400.ttf')]);
  const out: { name: string; data: ArrayBuffer; weight: 400 | 700; style: 'normal' }[] = [];
  if (b) out.push({ name: 'Frank', data: b, weight: 700, style: 'normal' });
  if (r) out.push({ name: 'Frank', data: r, weight: 400, style: 'normal' });
  return out;
}

const headers = { 'cache-control': 'public, max-age=86400, s-maxage=604800' };

export async function witnessCard(o: { nameEn: string; nameHe?: string; line: string; portrait?: string | null }) {
  const [f, pic] = await Promise.all([fonts(), o.portrait ? asset(o.portrait) : Promise.resolve(null)]);
  const type = o.portrait?.endsWith('.png') ? 'image/png' : 'image/jpeg';
  const size = o.nameEn.length > 26 ? 64 : o.nameEn.length > 18 ? 76 : 88;
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: 'flex', background: BG, fontFamily: 'Frank', color: INK }}>
        {pic ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dataUrl(pic, type)} width={440} height={630} style={{ objectFit: 'cover', objectPosition: 'top', filter: 'grayscale(100%)' }} alt="" />
        ) : (
          <div style={{ width: 440, height: 630, display: 'flex', background: '#1a1714' }} />
        )}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 64px', borderLeft: `6px solid ${BRASS}` }}>
          <div style={{ fontSize: 26, letterSpacing: 4, color: BRASS, textTransform: 'uppercase' }}>Testimony at the Eichmann trial</div>
          <div style={{ fontSize: size, fontWeight: 700, lineHeight: 1.05, marginTop: 22 }}>{o.nameEn}</div>
          {o.nameHe ? <div style={{ fontSize: 52, color: MUTE, marginTop: 14, display: 'flex', justifyContent: 'flex-start' }}>{rtl(o.nameHe)}</div> : null}
          <div style={{ fontSize: 30, color: MUTE, marginTop: 30 }}>{o.line}</div>
          <div style={{ fontSize: 24, color: MUTE, marginTop: 48, display: 'flex' }}>
            theeichmanntrial.org
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: f, headers },
  );
}

export async function sessionCard(o: { title: string; line: string; names: string[] }) {
  const [f, bg] = await Promise.all([fonts(), asset('/herobg.jpg')]);
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: 'flex', position: 'relative', background: BG, fontFamily: 'Frank', color: INK }}>
        {bg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dataUrl(bg, 'image/jpeg')} width={W} height={H} style={{ position: 'absolute', top: 0, left: 0, objectFit: 'cover', opacity: 0.28, filter: 'grayscale(100%)' }} alt="" />
        ) : null}
        <div style={{ position: 'absolute', top: 0, left: 0, width: W, height: H, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 90px' }}>
          <div style={{ fontSize: 26, letterSpacing: 4, color: BRASS, textTransform: 'uppercase' }}>The trial of Adolf Eichmann · Jerusalem 1961</div>
          <div style={{ fontSize: 100, fontWeight: 700, lineHeight: 1.05, marginTop: 20 }}>{o.title}</div>
          <div style={{ fontSize: 34, color: MUTE, marginTop: 18 }}>{o.line}</div>
          {o.names.length ? <div style={{ fontSize: 32, marginTop: 34, color: INK, display: 'flex' }}>{'Witnesses: ' + o.names.join(', ')}</div> : null}
          <div style={{ fontSize: 24, color: MUTE, marginTop: 50 }}>theeichmanntrial.org</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: f, headers },
  );
}
