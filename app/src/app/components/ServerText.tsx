// The page's text, rendered on the server from its markdown version (src/lib/agent-md.ts), for
// readers that run no JavaScript: agents, text browsers, archivers. Once scripts run, the
// interactive view replaces it (html.js .ssr-text is hidden in globals.css, the class set in
// the layout's head before the first paint).
import type { ReactNode } from 'react';

/** Links in the markdown point at .md pages; here they point at the HTML page. */
const href = (u: string) => u.replace(/\.md(?=$|[?#])/, '').replace(/^\/index$/, '/');

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${n++}`;
    if (m[1]) out.push(<a key={k} href={href(m[2])}>{m[1]}</a>);
    else if (m[3]) out.push(<strong key={k}>{m[3]}</strong>);
    else out.push(<code key={k}>{m[4]}</code>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function ServerText({ md, max = 9000, h1 = true, more }: { md: string | null; max?: number; h1?: boolean; more?: string }) {
  if (!md) return null;
  let text = md;
  let cut = false;
  if (text.length > max) {
    // cut at a line end, or inside a long line of links at the last separator
    const nl = text.lastIndexOf('\n', max);
    const sep = text.lastIndexOf(' · ', max);
    text = text.slice(0, sep > nl ? sep : nl);
    cut = true;
  }
  const blocks: ReactNode[] = [];
  let list: ReactNode[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={`ul${blocks.length}`}>{list}</ul>);
    list = [];
  };
  text.split('\n').forEach((raw, i) => {
    const l = raw.trimEnd();
    const k = `b${i}`;
    if (/^\s*- /.test(l)) { list.push(<li key={k}>{inline(l.replace(/^\s*- /, ''), k)}</li>); return; }
    if (/^ {2}\S/.test(l) && list.length) { list.push(<li key={k}>{inline(l.trim(), k)}</li>); return; }
    flush();
    if (!l.trim()) return;
    const h = /^(#{1,4}) (.*)$/.exec(l);
    if (h) {
      const level = Math.min(4, h[1].length + (h1 ? 0 : 1));
      const Tag = `h${level}` as 'h1';
      blocks.push(<Tag key={k}>{inline(h[2], k)}</Tag>);
    } else if (l.startsWith('> ')) blocks.push(<blockquote key={k}>{inline(l.slice(2), k)}</blockquote>);
    else blocks.push(<p key={k}>{inline(l, k)}</p>);
  });
  flush();
  return (
    <section className="ssr-text max-w-4xl mx-auto px-6 pt-28 pb-10 text-stone-300 leading-relaxed">
      {blocks}
      {cut && more && <p><a href={more}>Continue reading: the full text as markdown</a></p>}
    </section>
  );
}
