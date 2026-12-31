// TypeScript or ESM (e.g., `demo.ts` or `demo.mjs`)
import { chdir } from 'node:process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// curtiz-japanese-nlp looks up its data files relative to the current working
// directory, so run from this script's directory regardless of where it's invoked.
chdir(dirname(fileURLToPath(import.meta.url)));

const curtiz = await import('curtiz-japanese-nlp');
const result = await curtiz.handleSentence('それは昨日のことちゃった');
console.dir(result, { depth: null });
