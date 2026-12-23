// Crawlers the archive does not serve: AI-model training crawlers, and SEO/marketing crawlers
// that send no readers. Named in robots.txt; the SEO ones that ignore it are refused in src/proxy.ts.
// (Cloudflare firewall rules stop them by name at the edge. Keep Cloudflare's own "block AI training"
// setting off: since September 2026 it blocks Googlebot and Bingbot too.)

export const TRAINING_BOTS = [
  'GPTBot', 'ClaudeBot', 'anthropic-ai', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider', 'Diffbot',
  'omgili', 'omgilibot', 'Meta-ExternalAgent', 'FacebookBot', 'cohere-ai', 'cohere-training-data-crawler', 'Amazonbot',
  'PanguBot', 'ImagesiftBot', 'Timpibot', 'img2dataset', 'AI2Bot', 'Ai2Bot-Dolma', 'Kangaroo Bot', 'Webzio-Extended', 'YouBot',
];

export const SEO_BOTS = [
  'AhrefsBot', 'AhrefsSiteAudit', 'SemrushBot', 'SiteAuditBot', 'SplitSignalBot', 'MJ12bot', 'DotBot', 'rogerbot', 'BLEXBot',
  'DataForSeoBot', 'SEOkicks', 'serpstatbot', 'Barkrowler', 'MegaIndex', 'linkdexbot', 'Screaming Frog SEO Spider', 'ZoominfoBot',
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Refused outright (robots.txt is still served to them). Training crawlers are left to Cloudflare. */
export const BLOCKED_RE = new RegExp(SEO_BOTS.map(esc).join('|'), 'i');
