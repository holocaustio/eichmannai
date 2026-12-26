# The Eichmann Trial: ChatGPT plugin

The package OpenAI's plugin directory takes for the archive. It is a thin listing over the
archive's public MCP server at `https://theeichmanntrial.org/mcp` (streamable HTTP, OAuth sign-in
with a Holocaust IO account, seven read-only tools). Nothing here runs code; the server is the site itself.

- `plugin.json`: listing, links, starter prompts, review test cases (5 positive, 3 negative)
- `mcp.json`: the server URL and `auth: oauth`
- `assets/`: `logo.png` (1024 px), `icon.png` (256 px), `icon.svg` (source)

Build the ZIP: `./build.sh` writes `eichmann-trial-plugin.zip`.

## Submitting (done by the publisher, Alon Carmel)

1. In the OpenAI Platform dashboard, complete **individual identity verification** (the plugin is
   published under the verified name).
2. At https://platform.openai.com/plugins, create the plugin, add the MCP server URL
   `https://theeichmanntrial.org/mcp` with auth **OAuth**.
3. **Domain verification**: copy the token from the connect drawer, then set it on the prod worker
   (plain variable, not secret) and redeploy, or ask Claude to:
   `npx wrangler deploy -c wrangler.embedded.jsonc --var OPENAI_APPS_CHALLENGE:<token>` from `app/`
   (or add it under `vars` in `wrangler.embedded.jsonc`). Check:
   `https://theeichmanntrial.org/.well-known/openai-apps-challenge` returns the token alone.
4. Record a short **demo video** (search a witness, quote a line, open the link) and put its URL in
   `review.demo_recording_url` in `plugin.json`; rebuild the ZIP.
5. Pick the **category** from the dashboard list (the file says `Education`; change it if the list
   names it differently) and, if asked, the **countries**.
6. Upload the ZIP, submit for review, then **publish** once approved.

Listing copy rules: no price or "free" claims, no "official"/"best", no comparisons.
