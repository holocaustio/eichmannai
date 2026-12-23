import type { MetadataRoute } from 'next';
import { TRAINING_BOTS, SEO_BOTS } from '@/lib/bots';

/**
 * The archive is for people, and for the agents that people send: an assistant fetching a page
 * because someone asked it about the trial is welcome. Crawlers that collect pages to train AI
 * models, and SEO tools that crawl to sell link data, are not (Cloudflare blocks the training
 * crawlers at the edge; src/proxy.ts refuses the SEO crawlers that ignore this file).
 * Search engines index the HTML pages; the markdown copies, the API and the MCP server are for agents.
 */
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://theeichmanntrial.org';
const COPIES = ['/md/', '/*.md$', '/api/', '/mcp'];

/** Agents acting for a person: they fetch a page because someone asked, and cite it. */
const HUMAN_DRIVEN_AGENTS = [
  'ChatGPT-User', // ChatGPT fetching a page for a person
  'Claude-User', // Claude fetching a page for a person
  'Perplexity-User', 'DuckAssistBot', 'MistralAI-User', 'Gemini-Deep-Research',
];

/** AI search indexes (ChatGPT search, Claude, Perplexity): they cite and link, they don't train. */
const AI_SEARCH = ['OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: COPIES },
      { userAgent: HUMAN_DRIVEN_AGENTS, allow: ['/', '/llms.txt', '/llms-full.txt', '/agents.md', '/openapi.json', '/mcp', '/md/', '/*.md$', '/api/v2/search', '/api/v2/suggest'] },
      // AI search indexes send readers, so they may read the pages, slowly (the firewall lets them in too)
      { userAgent: AI_SEARCH, allow: '/', disallow: COPIES, crawlDelay: 10 },
      { userAgent: [...TRAINING_BOTS, ...SEO_BOTS], disallow: '/' },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
