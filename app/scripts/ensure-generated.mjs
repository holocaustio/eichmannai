// Lets the type check run without the Git LFS transcripts: writes an empty
// src/generated/bundled-data.ts when there is none. `next build` always replaces it with
// the real one (gen-bundled-data.mjs); an existing file is left alone.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const file = new URL('../src/generated/bundled-data.ts', import.meta.url);
if (!existsSync(file)) {
  mkdirSync(new URL('.', file), { recursive: true });
  writeFileSync(
    file,
    '// Empty placeholder from scripts/ensure-generated.mjs - run scripts/gen-bundled-data.mjs for the real data.\n' +
      'export const OCR_SIZES: Record<string, number> = {};\n' +
      'export const BUNDLED_FILES: Record<string, string> = {};\n',
  );
  console.log('src/generated/bundled-data.ts: empty placeholder written (enough for types and tests, not for running the site)');
}
