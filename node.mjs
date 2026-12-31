// Express API for Japanese sentence analysis via curtiz-japanese-nlp
import { chdir } from 'node:process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import express from 'express';
import cors from 'cors';

// curtiz-japanese-nlp looks up its data files relative to the current working
// directory, so run from this script's directory regardless of where it's invoked.
const scriptDir = dirname(fileURLToPath(import.meta.url));
chdir(scriptDir);

const curtiz = await import('curtiz-japanese-nlp');

const require = createRequire(import.meta.url);
const kanjiGraphPath = require.resolve('curtiz-japanese-nlp/wanikani-kanji-graph.json');
const { metadata: _metadata, ...kanjiComponents } = JSON.parse(readFileSync(kanjiGraphPath, 'utf8'));
const kanjidic = await require('curtiz-japanese-nlp/kanjidic.js').setupSimple();
const extraRadicals = JSON.parse(readFileSync(resolve(scriptDir, 'wanikani-extra-radicals.json'), 'utf8'));
delete extraRadicals._comment;

// Kanjidic2 sometimes only has a terse radical description (or is missing some
// radical glyphs entirely), so fill in those gaps explicitly.
const RADICAL_MEANING_OVERRIDES = {
  '禾': 'grain',
  '耂': 'old man radical',
  '覀': 'west radical',
  '⿱𭕄冖': 'top of 学/堂 (schoolhouse): ⺌ (small) over 冖 (crown)',
  '⿱亠厶': 'top of 育 (raise): 亠 (lid) over 厶',
  '⿰⿱丅耳攵': 'left part of 敢/厳 (daring) plus 攵 (strike)',
};

function getMeaning(character) {
  if (RADICAL_MEANING_OVERRIDES[character]) return RADICAL_MEANING_OVERRIDES[character];

  const kdMeanings = kanjidic[character]?.meanings ?? [];
  if (kdMeanings.length > 0) {
    const cleaned = kdMeanings
      .map((m) => m.replace(/\s*\(no\.\s*\d+\)/i, '').trim())
      .filter(Boolean);
    // Prefer ordinary definitions over "X radical" descriptions when both exist.
    const ordinary = cleaned.filter((m) => !/\bradical\b/i.test(m));
    return (ordinary.length > 0 ? ordinary : cleaned).join('; ');
  }

  if (extraRadicals[character]) {
    return extraRadicals[character].split(';')[0].trim();
  }

  return null;
}

function buildComponentTree(character, ancestors = new Set()) {
  const nextAncestors = new Set(ancestors);
  nextAncestors.add(character);

  const direct = Array.isArray(kanjiComponents[character]) ? kanjiComponents[character] : [];
  const seen = new Set();
  const components = [];
  for (const child of direct) {
    // The graph uses self-references for atomic characters/radicals.
    if (child === character || nextAncestors.has(child) || seen.has(child)) continue;
    seen.add(child);
    components.push(buildComponentTree(child, nextAncestors));
  }

  return { character, meaning: getMeaning(character), components };
}

function collectRadicals(node, radicals = [], seen = new Set()) {
  if (node.components.length === 0) {
    if (!seen.has(node.character)) {
      seen.add(node.character);
      radicals.push({ character: node.character, meaning: node.meaning });
    }
    return radicals;
  }
  for (const child of node.components) {
    collectRadicals(child, radicals, seen);
  }
  return radicals;
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// POST /api/v1/sentence  { "sentence": "それは昨日のことちゃった", "overrides": {}, "nBest": 1 }
app.post('/api/v1/sentence', asyncHandler(async (req, res) => {
  const { sentence, overrides = {}, nBest = 1 } = req.body ?? {};

  if (typeof sentence !== 'string' || sentence.trim() === '') {
    return res.status(400).json({ error: '`sentence` must be a non-empty string' });
  }
  if (typeof overrides !== 'object' || overrides === null || Array.isArray(overrides)) {
    return res.status(400).json({ error: '`overrides` must be an object' });
  }
  if (!Number.isInteger(nBest) || nBest < 1) {
    return res.status(400).json({ error: '`nBest` must be a positive integer' });
  }

  const result = await curtiz.handleSentence(sentence, overrides, true, true, nBest);
  res.json(result);
}));

// GET /api/v1/sentence/:sentence
app.get('/api/v1/sentence/:sentence', asyncHandler(async (req, res) => {
  const { sentence = '' } = req.params;
  if (sentence.trim() === '') {
    return res.status(400).json({ error: '`sentence` must be a non-empty string' });
  }
  const result = await curtiz.handleSentence(sentence);
  res.json(result);
}));

// GET /api/v1/kanji/:kanji/radicals
app.get('/api/v1/kanji/:kanji/radicals', (req, res) => {
  const { kanji = '' } = req.params;
  if ([...kanji].length !== 1) {
    return res.status(400).json({ error: '`kanji` must be a single character' });
  }
  if (!Object.prototype.hasOwnProperty.call(kanjiComponents, kanji)) {
    return res.status(404).json({
      error: `No decomposition data available for "${kanji}"`,
      hint: 'The bundled WaniKani component graph covers 2,055 kanji.',
    });
  }
  const decomposition = buildComponentTree(kanji);
  res.json({
    kanji,
    decomposition,
    radicals: collectRadicals(decomposition),
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '127.0.0.1';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  app.listen(port, host, () => {
    console.log(`Japanese NLP API listening at http://${host}:${port}`);
  });
}

export default app;
