import { originOf, LAST_SESSION } from '@/lib/trial';

/** OpenAPI description of the archive's read API (no key, CORS open). */
export function GET(req: Request) {
  const o = originOf(req);
  const lang = { name: 'lang', in: 'query', schema: { type: 'string', enum: ['en', 'he'] }, description: 'en: English transcript (Nizkor Project); he: Hebrew protocol (Israel State Archives).' };
  const problem = { description: 'Error (RFC 9457 problem details)', content: { 'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } } } };
  const errs = { '400': problem, '404': problem, '503': problem };
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'The Eichmann Trial: read API',
      version: '2.0.0',
      description: `The complete court record of the 1961 trial of Adolf Eichmann: every session in English and Hebrew, 110 testimonies aligned line by line, and the people, places, organisations, documents and events named in testimony. Free, no key. Versioning: the version is in the path (/api/v2); a breaking change gets a new path, and an old one stays at least 6 months after its successor, announced with Deprecation and Sunset headers and on ${o}/developers. For agents, the MCP server at ${o}/mcp and the markdown pages (${o}/llms.txt) are usually easier; agents sign in for those (${o}/auth.md). How to cite a line: ${o}/agents.md`,
      contact: { url: `${o}/contact` },
      'x-versioning': 'The version is in the path (/api/v2). A breaking change gets a new path; an old version is kept for at least 6 months after its successor ships, announced with Deprecation and Sunset headers and on /developers.',
    },
    servers: [{ url: o }],
    externalDocs: { url: `${o}/developers`, description: 'Developer guide: API, MCP, markdown pages' },
    paths: {
      '/api/v2/search': {
        get: {
          operationId: 'searchTrial',
          summary: 'Search every line of the trial, English and Hebrew',
          description: 'The exact phrase first; if it is rare, every word anywhere in the line. A name the archive knows is also searched in the other language. Each result has href, the link to the exact line.',
          parameters: [
            { name: 'q', in: 'query', required: true, schema: { type: 'string', minLength: 3, maxLength: 200 }, example: 'Anton Schmid' },
            lang,
            { name: 'scope', in: 'query', schema: { type: 'string', enum: ['all', 'testimony'] }, description: 'testimony: only lines inside witness testimony.' },
            { name: 'witness', in: 'query', schema: { type: 'string' }, description: 'A witness id, e.g. abba-kowner.' },
            { name: 'page', in: 'query', schema: { type: 'integer', minimum: 0, maximum: 40 } },
          ],
          responses: { '200': { description: 'Matching lines', content: { 'application/json': { schema: { $ref: '#/components/schemas/SearchResult' } } } }, ...errs },
        },
      },
      '/api/v2/suggest': {
        get: {
          operationId: 'lookupName',
          description: 'Autocomplete over every name the archive knows. Use it to turn a name into an id for /api/v2/doc (t:<witness id>, r:<record id>) or a page link (href).',
          summary: 'Find a witness, person, place, organisation, document, event or session by name (any spelling, English or Hebrew)',
          parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string', minLength: 2 }, example: 'Kovner' }],
          responses: { '200': { description: 'Up to 10 names', content: { 'application/json': { schema: { type: 'object', properties: { q: { type: 'string' }, items: { type: 'array', items: { type: 'object', properties: { href: { type: 'string' }, kind: { type: 'string' }, label: { type: 'string' }, labelHe: { type: ['string', 'null'] }, sub: { type: ['string', 'null'] }, matched: { type: ['string', 'null'] } } } } } } } } }, ...errs },
        },
      },
      '/api/v2/doc': {
        get: {
          operationId: 'getDocument',
          summary: 'A testimony, a record, the witness list, or a session transcript',
          description: `key=t:<witness id> (a testimony: card, facts, events, entities); key=t:<witness id>:<session> (its aligned English and Hebrew lines in that session); key=r:<record id> (a person, place, organisation, document or event); key=witnesses; key=paths (reading paths); key=manifest. Or session=<1-${LAST_SESSION}>&lang=en|he for a whole session's transcript.`,
          parameters: [
            { name: 'key', in: 'query', schema: { type: 'string' }, examples: { testimony: { value: 't:abba-kowner' }, lines: { value: 't:abba-kowner:27' }, record: { value: 'r:place-vilna' }, list: { value: 'witnesses' } } },
            { name: 'session', in: 'query', schema: { type: 'integer', minimum: 1, maximum: LAST_SESSION } },
            lang,
          ],
          responses: { '200': { description: 'The document', content: { 'application/json': { schema: { type: 'object' } } } }, ...errs },
        },
      },
    },
    components: {
      schemas: {
        Problem: {
          type: 'object',
          description: 'Every error is a JSON problem object (RFC 9457) with a stable code and a hint on how to fix the request.',
          required: ['status', 'code', 'detail'],
          properties: {
            type: { type: 'string', format: 'uri' },
            title: { type: 'string' },
            status: { type: 'integer', description: 'The HTTP status' },
            code: { type: 'string', enum: ['missing_query', 'bad_page', 'bad_lang', 'missing_key', 'bad_key', 'bad_session', 'not_found', 'no_such_endpoint', 'database_unavailable'], description: 'Stable, machine-readable error code' },
            detail: { type: 'string', description: 'What went wrong' },
            error: { type: 'string', description: 'Same as detail' },
            hint: { type: 'string', description: 'How to fix the request' },
            docs: { type: 'string', format: 'uri' },
          },
        },
        SearchResult: {
          type: 'object',
          properties: {
            q: { type: 'string' }, mode: { type: 'string', enum: ['phrase', 'words', 'none'] }, total: { type: 'integer' }, page: { type: 'integer' }, pageSize: { type: 'integer' },
            alsoAs: { type: 'array', items: { type: 'string' } },
            byLang: { type: 'object', properties: { en: { type: 'integer' }, he: { type: 'integer' } } },
            witnesses: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, n: { type: 'integer' }, nameEn: { type: 'string' }, nameHe: { type: 'string' } } } },
            results: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  lang: { type: 'string' }, session: { type: 'integer' }, i: { type: 'integer', description: 'Turn number in that language' }, speaker: { type: ['string', 'null'] },
                  witness: { type: ['string', 'null'] }, witnessName: { type: ['string', 'null'] }, witnessNameHe: { type: ['string', 'null'] },
                  text: { type: 'string', description: 'About 300 characters around the first hit' }, marks: { type: 'array', items: { type: 'array', items: { type: 'integer' } } },
                  href: { type: 'string', description: 'Path to the exact line on the site' },
                },
              },
            },
          },
        },
      },
    },
  };
  return Response.json(spec, { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
