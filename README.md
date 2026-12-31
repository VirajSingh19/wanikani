# WaniKani — Curtiz Japanese NLP Example

A minimal Node.js project that analyzes Japanese sentences with
[`curtiz-japanese-nlp`](https://github.com/fasiha/curtiz-japanese-nlp),
organized as a pnpm workspace:

```text
.
├── apps/
│   ├── backend/   # Express Japanese NLP API
│   ├── web/       # empty placeholder app
│   └── mobile/    # empty placeholder app
├── patches/       # pnpm patches applied to dependencies
├── pnpm-workspace.yaml
└── package.json
```

The backend Express API lives in `apps/backend` and is structured using an
Express boilerplate layout (`app.js`, auto-loaded `api/routes`, `controllers`,
`lib`, and `startup`). It exposes `curtiz.handleSentence()` over HTTP, returning
the full analysis (morphemes, bunsetsu/dependency parsing, furigana, dictionary
hits, kanji info, etc.).

## Prerequisites

- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) (tested with Node 22) and [pnpm](https://pnpm.io/)
- [MeCab](https://taku910.github.io/mecab/) with [UniDic](https://clrd.ninjal.ac.jp/unidic/)
- [J.DepP](https://www.tkl.iis.u-tokyo.ac.jp/~ynaga/jdepp/) available as `jdepp` on your `PATH`

### macOS: install MeCab and UniDic (Homebrew)

```sh
brew install mecab mecab-unidic
```

### Build and install J.DepP

```sh
curl -LO https://www.tkl.iis.u-tokyo.ac.jp/~ynaga/jdepp/jdepp-latest.tar.gz
tar xzf jdepp-latest.tar.gz
cd jdepp-2022-03-18

# If MeCab/UniDic are in a non-standard location, see `./configure --help`.
./configure --with-mecab-dict=UNI --prefix="$HOME/.local"
make
make model
make install

# Add J.DepP to your PATH (add this to ~/.zshrc or ~/.bashrc to persist it).
export PATH="$HOME/.local/bin:$PATH"
```

Verify the install:

```sh
which jdepp
echo 'それは昨日のことちゃった' | jdepp
```

> On Linux, install MeCab and UniDic with your package manager, then use the
> appropriate `--with-mecab-dict` / `--with-mecab-config` options when building
> J.DepP.

## Install Node dependencies

From the workspace root:

```sh
pnpm install
```

This installs the backend's dependencies (`curtiz-japanese-nlp`, Express, CORS,
AJV, Lodash, Winston, dotenv, and their dependencies) for all workspace apps
from a single lockfile. `pnpm-workspace.yaml` allows the `leveldown` native build
and applies the `patches/curtiz-japanese-nlp@3.0.0.patch` patch (adds compiled
`lemmaVsLiteral.js`, `combinatorics.js`, and `utils.js` that are missing from
the upstream package tarball).

## Required data files

`curtiz-japanese-nlp` expects these files in `apps/backend/` (paths are
resolved relative to the backend directory because `app.js` and
`lib/japanese.js` change into it before loading the package):

1. **JMdict-Simplified** — download `jmdict-eng-*.json` from the
   [JMdict-Simplified releases](https://github.com/scriptin/jmdict-simplified/releases)
   and place it in `apps/backend/` as `jmdict-eng-3.6.2.json` (any
   `jmdict-eng-*.json` works; the lexicographically latest one is used).
2. **JMdict-Furigana** — download `JmdictFurigana.json.gz` from the
   [JmdictFurigana releases](https://github.com/Doublevil/JmdictFurigana/releases),
   unzip it, and place `JmdictFurigana.json` in `apps/backend/`.
3. **KANJIDIC2** — `kanjidic2.xml.gz` from the
   [KANJIDIC Project](http://www.edrdg.org/wiki/index.php/KANJIDIC_Project).
   This file is already included in the repository.

Expected layout:

```text
.
├── package.json                   # Workspace root scripts
├── pnpm-workspace.yaml            # Workspace config (apps/*)
├── pnpm-lock.yaml
├── patches/
│   └── curtiz-japanese-nlp@3.0.0.patch
└── apps/
    ├── backend/
    │   ├── app.js                 # Express app entry point
    │   ├── api/
    │   │   ├── app.js             # Auto-loads route files
    │   │   └── routes/v1/
    │   │       ├── sentence/get.js        # GET  /api/v1/sentence/:sentence
    │   │       ├── sentence/post.js       # POST /api/v1/sentence
    │   │       └── kanji/radicals/get.js  # GET  /api/v1/kanji/:kanji/radicals
    │   ├── controllers/
    │   │   ├── Controller.js
    │   │   ├── JapaneseController.js
    │   │   └── KanjiController.js
    │   ├── lib/
    │   │   ├── japanese.js        # Curtiz/KANJIDIC data + NLP helpers
    │   │   ├── routeUtil.js       # AJV validation + response helper
    │   │   ├── response.js
    │   │   ├── errorHandler.js
    │   │   ├── ApiError.js
    │   │   ├── addFormat.js
    │   │   └── logger.js
    │   ├── startup/
    │   │   ├── index.js
    │   │   ├── initBrunoCollection.js # Syncs the Bruno collection on startup
    │   │   └── initNlp.js         # Loads/validates NLP data on startup
    │   ├── scripts/
    │   │   └── syncBruno.js       # Syncs all API routes to a Bruno collection
    │   ├── .env / .env.example
    │   ├── JmdictFurigana.json
    │   ├── wanikani-extra-radicals.json
    │   ├── jlpt-kanji.json        # committed JLPT N1-N5 kanji dataset
    │   ├── jmdict-eng-3.6.2.json
    │   ├── kanjidic2.xml.gz
    │   └── jmdict-simplified/     # generated automatically on first run
    ├── web/
    │   └── package.json           # placeholder app
    └── mobile/
        └── package.json           # placeholder app
```

On the first run, `curtiz-japanese-nlp` builds a LevelDB cache in
`jmdict-simplified/` from the JMdict JSON file. This takes a few seconds and
prints progress (`... entries written`). The generated cache and the data
files are not meant to be committed.

## Run

Copy/configure `.env` if needed:

```sh
cp apps/backend/.env.example apps/backend/.env
```

Then start the backend from the workspace root:

```sh
pnpm start
# or
npm start
# or directly
pnpm --filter @wanikani/backend start
```

For auto-restart during development:

```sh
pnpm backend:dev
```

The server listens on `http://127.0.0.1:3000` by default. The backend entry
point also works from any working directory:

```sh
node /path/to/WaniKani/apps/backend/app.js
```

### Sync the Bruno collection

Set `BRUNO_COLLECTION_PATH` in `apps/backend/.env` to the absolute path of your
Bruno collection directory (the one containing `opencollection.yml`), then run:

```sh
pnpm sync:bruno
```

This discovers all registered routes (`/`, `/health`, and everything under
`/api`) and writes one request `.yml` file per endpoint into the collection
root. Existing request files at the collection root that are no longer backed
by a route are removed; `opencollection.yml`, folders, and environment files are
left untouched. The request URLs are built from `HOST` and `PORT` in
`apps/backend/.env`, and known endpoints include example params/bodies.

The same sync also runs automatically when the backend starts (before the NLP
data finishes initializing). If `BRUNO_COLLECTION_PATH` is unset or does not
point at a valid Bruno collection, startup logs a warning and continues.

### API endpoints

**Health check**

```sh
curl http://127.0.0.1:3000/health
# {"status":"ok"}
```

**Analyze a sentence (POST)**

```sh
curl -X POST http://127.0.0.1:3000/api/v1/sentence \
  -H 'Content-Type: application/json' \
  -d '{"sentence":"それは昨日のことちゃった"}'
```

Request body fields:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `sentence` | string | yes | Japanese sentence to analyze |
| `overrides` | object | no | Morpheme literal → furigana overrides |
| `nBest` | integer ≥ 1 | no | Number of MeCab parses to return (default `1`) |

**Analyze a sentence (GET)**

```sh
curl 'http://127.0.0.1:3000/api/v1/sentence/%E3%81%9D%E3%82%8C%E3%81%AF%E6%98%A8%E6%97%A5%E3%81%AE%E3%81%93%E3%81%A8%E3%81%A1%E3%82%83%E3%81%A3%E3%81%9F'
```

**List JLPT kanji**

```sh
curl 'http://127.0.0.1:3000/api/v1/kanji'                 # all 2,211 kanji
curl 'http://127.0.0.1:3000/api/v1/kanji?jlpt=N5'         # filter by level
curl 'http://127.0.0.1:3000/api/v1/kanji/jlpt/N5'         # same, path form
```

Returns the standard envelope with `result` an array of JLPT kanji, ordered
from N5 (easiest) to N1 (hardest), and by frequency within each level. The
`jlpt` query/path value is `N1`–`N5` (case-insensitive); omitting it returns all
levels. Counts per level: N5 = 79, N4 = 166, N3 = 367, N2 = 367, N1 = 1,232.

Each entry contains:

```json
{
  "kanji": "日",
  "jlpt": "N5",
  "strokes": 4,
  "grade": 1,
  "frequency": 1,
  "meanings": ["Day", "Sun", "Japan", "Counter For Days"],
  "readings": {
    "on": ["にち", "じつ"],
    "kun": ["ひ", "-び", "-か"]
  },
  "wanikaniLevel": 2
}
```

Data comes from [davidluzgouveia/kanji-data](https://github.com/davidluzgouveia/kanji-data)
(MIT; based on KANJIDIC and Tanos JLPT lists), bundled at
`apps/backend/jlpt-kanji.json`. Invalid levels or unknown query parameters
return `400`.

**Break a kanji into radicals/components**

```sh
curl 'http://127.0.0.1:3000/api/v1/kanji/%E8%AA%9E/radicals'   # 語
curl 'http://127.0.0.1:3000/api/v1/kanji/%E7%A7%81/radicals'   # 私
```

Response:

```json
{
  "isError": false,
  "detail": "",
  "result": {
    "kanji": "私",
    "decomposition": {
      "character": "私",
      "meaning": "private; I; me",
      "components": [
        { "character": "禾", "meaning": "grain", "components": [] },
        { "character": "ム", "meaning": "katakana MU", "components": [] }
      ]
    },
    "radicals": [
      { "character": "禾", "meaning": "grain" },
      { "character": "ム", "meaning": "katakana MU" }
    ]
  }
}
```

This uses the WaniKani component graph bundled with `curtiz-japanese-nlp`
(~2,055 kanji). It returns a nested decomposition tree with English meanings
for every node, plus a flattened list of terminal components/radicals. Meanings
come from `kanjidic2.xml.gz`, supplemented by `wanikani-extra-radicals.json`
(from [fasiha/obsidian-japanese-quizzer](https://github.com/fasiha/obsidian-japanese-quizzer))
for WaniKani radicals not present in KANJIDIC2. Unknown kanji return `404`.
Note that this is a component decomposition, not the traditional 214 Kangxi
radical number.

All `/api/*` responses use the boilerplate envelope:

```json
{ "isError": false, "detail": "", "result": ... }
```

Validation errors return `400`, unknown kanji return `404`, and errors are
returned as:

```json
{ "isError": true, "detail": "...", "result": "...", "status": 400 }
```

### Optional environment variables

`.env` is loaded automatically from `apps/backend/` (see
`apps/backend/.env.example`).

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP server port | `3000` |
| `HOST` | HTTP server bind address | `127.0.0.1` |
| `JMDICT_FURIGANA` | Path to `JmdictFurigana.json` | `JmdictFurigana.json` |
| `JMDICT_SIMPLIFIED_JSON` | Path to `jmdict-eng-*.json` | Latest `jmdict-eng-*.json` in `apps/backend/` |
| `JMDICT_SIMPLIFIED_LEVELDB` | Directory for the LevelDB cache | `jmdict-simplified` |
| `BRUNO_COLLECTION_PATH` | Absolute path to the Bruno collection synced by `pnpm sync:bruno` | unset |

Example:

```sh
PORT=8080 JMDICT_SIMPLIFIED_JSON=./jmdict-eng-3.6.2.json pnpm start
```

## Troubleshooting

- **`Kanjidic2 missing`** — `kanjidic2.xml.gz` is not in the directory where
  the package is looking. Make sure it exists in `apps/backend/`.
- **`Unable to find jmdict-eng-...json` / JMdict-Furigana download
  instructions** — one of the required data files above is missing or
  improperly named.
- **`jdepp: command not found`** — J.DepP is not on your `PATH`. Add
  `$HOME/.local/bin` to `PATH` after installing it.
- **`Error [OpenError]: IO error: lock jmdict-simplified/LOCK: Resource
  temporarily unavailable`** — LevelDB only allows one process to open the
  database at a time. Wait for the other server process to finish/stop, then
  retry.
- **First run appears to hang after printing `... entries written`** — it is
  building the `apps/backend/jmdict-simplified/` cache during startup. Let it
  finish; subsequent runs are fast.
- **Cache seems corrupted** — stop any running process, delete the
  `apps/backend/jmdict-simplified/` directory, and rerun `pnpm start` to
  rebuild it.
