// Entries for the agent catalogs: /.well-known/ard.json (Agentic Resource Discovery v0.91) and
// /.well-known/ai-catalog.json (AI Catalog 0.9). The same three resources: the MCP server (by its
// server card), the REST API (by its OpenAPI document) and the llms.txt guide.
export function catalogEntries(o: string) {
  const host = new URL(o).hostname;
  const trust = { identity: `https://${host}`, identityType: 'https' };
  return [
    {
      identifier: `urn:air:${host}:trial:mcp`,
      displayName: 'The Eichmann Trial: MCP server',
      description: 'Search and read the complete 1961 Eichmann trial record, English and Hebrew, line by line. Read-only. Agents sign in, free.',
      type: 'application/mcp-server-card+json',
      url: `${o}/mcp/server-card`,
      tags: ['holocaust', 'history', 'court-transcript', 'mcp'],
      capabilities: ['search_trial', 'lookup', 'list_witnesses', 'get_testimony', 'get_session', 'get_line', 'get_record'],
      representativeQueries: ['What did witnesses at the Eichmann trial say about the Warsaw Ghetto?', 'Quote Abba Kovner\'s testimony at the Eichmann trial', 'Who testified about Auschwitz at the Eichmann trial?'],
      trustManifest: trust,
    },
    {
      identifier: `urn:air:${host}:trial:openapi`,
      displayName: 'The Eichmann Trial: read API',
      description: 'Free JSON API: full-text search, name lookup and documents for the Eichmann trial record. No key.',
      type: 'application/vnd.oai.openapi+json',
      url: `${o}/openapi.json`,
      tags: ['holocaust', 'history', 'rest-api'],
      representativeQueries: ['Search the Eichmann trial transcript through an API', 'Get the Hebrew protocol of an Eichmann trial session as JSON'],
      trustManifest: trust,
    },
    {
      identifier: `urn:air:${host}:trial:llms`,
      displayName: 'The Eichmann Trial: llms.txt guide',
      description: 'A map of the archive for AI agents, with markdown versions of every page.',
      type: 'text/plain',
      url: `${o}/llms.txt`,
      tags: ['holocaust', 'llms.txt', 'docs'],
      representativeQueries: ['Where can an agent read the Eichmann trial record as markdown?', 'How do I cite a line of the Eichmann trial transcript?'],
      trustManifest: trust,
    },
  ];
}
