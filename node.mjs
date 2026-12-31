// Express API for Japanese sentence analysis via curtiz-japanese-nlp
import { chdir } from 'node:process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';

// curtiz-japanese-nlp looks up its data files relative to the current working
// directory, so run from this script's directory regardless of where it's invoked.
const scriptDir = dirname(fileURLToPath(import.meta.url));
chdir(scriptDir);

const curtiz = await import('curtiz-japanese-nlp');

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
