// Domain verification for the archive's ChatGPT plugin: OpenAI fetches this path and expects the
// exact token from its plugin dashboard, as plain text. The token is set as the worker variable
// OPENAI_APPS_CHALLENGE (not a secret: it only proves control of the domain).
export function GET() {
  const token = (process.env.OPENAI_APPS_CHALLENGE || '').trim();
  if (!token) return new Response('Not configured', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  return new Response(token, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
