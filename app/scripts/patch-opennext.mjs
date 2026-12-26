// Post-build fix for the OpenNext bundle: `cookie@1` is CommonJS marked __esModule with no
// default export, so esbuild's interop leaves `import_cookie.default` undefined and every request
// that carries a Cookie header crashes with "Cannot read properties of undefined (reading 'parse')".
// Falls back to the module object itself. Runs after `opennextjs-cloudflare build`.
import { readFileSync, writeFileSync } from "node:fs";
const files = [
  ".open-next/middleware/handler.mjs",
  ".open-next/server-functions/default/handler.mjs",
  ".open-next/server-functions/default/index.mjs",
];
for (const f of files) {
  let s;
  try { s = readFileSync(f, "utf8"); } catch { continue; }
  const out = s.replace(/\b(import_cookie\d*)\.default\.(\w+)\(/g, "($1.default||$1).$2(");
  if (out !== s) { writeFileSync(f, out); console.log("patched cookie interop in", f); }
}
