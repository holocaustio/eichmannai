// One place for every page's search and link-preview metadata: its own title and description,
// canonical address, and a cover image for link previews (WhatsApp, Facebook, X, LinkedIn,
// Slack). Next.js replaces, not merges, a page's openGraph, so each page sets all of it here.
import type { Metadata } from 'next';

export const SITE_NAME = 'The Eichmann Trial';
export const DEFAULT_COVER = { url: '/images/socialcover.png', width: 1902, height: 1090, alt: 'The Eichmann Trial, Jerusalem 1961' };

type Cover = { url: string; width?: number; height?: number; alt?: string };

export function pageMeta(o: {
  title: string;          // the page's own title; " | The Eichmann Trial" is added for previews
  description: string;
  path: string;           // canonical path, e.g. /t/israel-carmel
  image?: Cover;          // defaults to the site cover
  keywords?: string[];
  type?: 'website' | 'article' | 'profile';
  absoluteTitle?: boolean; // the title already names the site
}): Metadata {
  const full = o.absoluteTitle ? o.title : `${o.title} | ${SITE_NAME}`;
  const image = o.image || DEFAULT_COVER;
  return {
    title: o.absoluteTitle ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: o.path },
    keywords: o.keywords,
    openGraph: {
      title: full,
      description: o.description,
      url: o.path,
      siteName: SITE_NAME,
      type: o.type || 'website',
      locale: 'en_US',
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: full, description: o.description, images: [image.url] },
  };
}

/** A description cut to a sentence boundary near n characters. */
export function clip(s: string | null | undefined, n = 200): string {
  const t = (s || '').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '));
  return (end > n * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…');
}
