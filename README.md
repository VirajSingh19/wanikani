# WaniKani — Curtiz Japanese NLP Example

A minimal Node.js project that analyzes Japanese sentences with
[`curtiz-japanese-nlp`](https://github.com/fasiha/curtiz-japanese-nlp),
organized as a pnpm workspace:

```text
.
├── apps/
│   ├── backend/   # Express Japanese NLP API
│   ├── web/       # Next.js (App Router) web app boilerplate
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
    │   │       ├── sentence/get.js                # GET  /api/v1/sentence/:sentence
    │   │       ├── sentence/post.js               # POST /api/v1/sentence
    │   │       ├── kanji/radicals-list/get.js     # GET  /api/v1/kanji/radicals
    │   │       └── kanji/radicals/get.js          # GET  /api/v1/kanji/:kanji/radicals
    │   ├── controllers/
    │   │   ├── Controller.js
    │   │   ├── JapaneseController.js
    │   │   └── KanjiController.js
    │   ├── lib/
    │   │   ├── japanese.js        # Curtiz/KANJIDIC data + NLP helpers
    │   │   ├── jlptKanji.js       # JLPT kanji dataset loader
    │   │   ├── kangxiRadicals.js  # Kangxi radical enrichment, search & usage stats
    │   │   ├── kanjiRadicals.js   # Kangxi variants + IDS structure parser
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
    │   ├── kangxi-radicals.json   # committed 214 Kangxi radicals dataset
    │   ├── kanji-ids.json         # committed IDS structures for graph kanji
    │   ├── jlpt-kanji.json        # committed JLPT N1-N5 kanji dataset
    │   ├── jmdict-eng-3.6.2.json
    │   ├── kanjidic2.xml.gz
    │   └── jmdict-simplified/     # generated automatically on first run
    ├── web/
    │   ├── src/app/               # Next.js App Router (layout, page, globals.css)
    │   ├── cloudflare.config.ts   # Cloudflare Worker config (vinext)
    │   ├── next.config.ts
    │   ├── vite.config.ts
    │   ├── package.json
    │   └── README.md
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

### Run the web app

The `apps/web` Next.js (App Router) boilerplate uses the same Next.js 16,
Tailwind CSS 4, and vinext/Cloudflare setup as the Nishant app. It runs on port
`3001` so it does not clash with the backend on `3000`.

```sh
pnpm web:dev     # start the web dev server at http://localhost:3001
pnpm web:build   # production build
pnpm web:start   # preview the production build
```

See `apps/web/README.md` for details.

**Web API endpoints used by the starter page**

- `GET http://127.0.0.1:3000/api/v1/kanji`
- `GET http://127.0.0.1:3000/api/v1/kanji/radicals`
- `GET http://127.0.0.1:3000/health`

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

**List all radicals**

```sh
curl 'http://127.0.0.1:3000/api/v1/kanji/radicals'
curl 'http://127.0.0.1:3000/api/v1/kanji/radicals?include=full'
curl 'http://127.0.0.1:3000/api/v1/kanji/radicals?q=water&strokes=4'
curl 'http://127.0.0.1:3000/api/v1/kanji/radicals?include=variants,stats&limit=10&offset=0'
```

Returns the standard envelope with `result` an array of all 214 traditional
Kangxi radicals ordered by their canonical number. By default each entry
contains the compact fields:

```json
{
  "number": 1,
  "character": "一",
  "meaning": "one"
}
```

Query options:

| Option | Description |
| --- | --- |
| `include` | Comma-separated extra fields: `reading`, `strokes`, `variants`, `examples`, `description`, `stats`, `url`. Use `full` (or `all`) to include all of them. |
| `q` | Case-insensitive search across the radical character, meaning, reading, description, variants and variant nicknames. |
| `strokes` | Exact stroke-count filter. |
| `minStrokes` / `maxStrokes` | Minimum/maximum stroke-count filters. `minStrokes` must be ≤ `maxStrokes`. |
| `limit` / `offset` | Pagination over the filtered list. |

The response includes `X-Total-Count` (total matching radicals before
pagination), `X-Returned-Count`, `X-Limit`, and `X-Offset` headers.

`include=full` returns the full explainable record for each radical, for
example:

```json
{
  "number": 85,
  "character": "水",
  "meaning": "water",
  "reading": "みず",
  "strokes": 4,
  "description": "Flowing water. Left form 氵 (さんずい) appears in hundreds of water-related kanji. 海 (sea). 酒 (alcohol).",
  "variants": [
    {
      "character": "氵",
      "position": "left",
      "nickname": "さんずい"
    },
    {
      "character": "氺",
      "position": "under/bottom",
      "positions": ["under", "bottom"],
      "nickname": "したみず"
    }
  ],
  "examples": [
    {
      "kanji": "水",
      "meanings": ["Water"],
      "strokes": 4,
      "grade": 1,
      "frequency": 223,
      "jlpt": "N5",
      "wanikaniLevel": 2
    }
  ],
  "stats": {
    "usedInKanji": 138,
    "topKanji": [
      {
        "kanji": "決",
        "meanings": ["Decide", "Fix", "Agree Upon", "Appoint"],
        "strokes": 7,
        "grade": 3,
        "frequency": 71,
        "jlpt": "N3",
        "wanikaniLevel": 8
      }
    ],
    "jlptBreakdown": {
      "N5": 1,
      "N4": 4,
      "N3": 20,
      "N2": 41,
      "N1": 68
    },
    "earliestWanikaniLevel": 2
  },
  "url": "/api/v1/kanji/%E6%B0%B4/radicals"
}
```

- `variants` are structured with `position` (from IDS component data plus
  description hints), `positions` when a form appears in multiple positions,
  and `nickname` (e.g. 氵 → さんずい, 忄 → りっしんべん, 阝 → おおざと/こざとへん).
- `examples` are the dataset's example kanji enriched with meanings, stroke
  count, grade, frequency, JLPT level and WaniKani level from `jlpt-kanji.json`.
- `stats` is derived from the bundled WaniKani component graph (~2,055 kanji):
  `usedInKanji` counts kanji whose decomposition contains the radical,
  `topKanji` lists the most frequent of those, `jlptBreakdown` counts them by
  JLPT level, and `earliestWanikaniLevel` is the lowest WaniKani level where it
  appears.
- `url` links to the detailed `GET /api/v1/kanji/:kanji/radicals` endpoint for
  that radical glyph.

The dataset is bundled at `apps/backend/kangxi-radicals.json` from the
[KanjiTest.Online radicals dataset](https://kanjitest.online/api/radicals.json)
(MIT license). Invalid query parameters return `400`.

**Break a kanji into radicals/components**

```sh
curl 'http://127.0.0.1:3000/api/v1/kanji/%E8%AA%9E/radicals'   # 語
curl 'http://127.0.0.1:3000/api/v1/kanji/%E7%A7%81/radicals'   # 私

# Request options
curl 'http://127.0.0.1:3000/api/v1/kanji/%E8%AA%9E/radicals?depth=1'
curl 'http://127.0.0.1:3000/api/v1/kanji/%E8%AA%9E/radicals?flat=true&include=kanji,kangxi,explanation'
```

Query options:

| Option | Values | Description |
| --- | --- | --- |
| `depth` | positive integer | Maximum decomposition depth. Omit for the full tree. Truncated nodes are marked `truncated: true`. |
| `include` | comma-separated `kanji`, `kangxi`, `explanation`, `examples` | Optional sections to include. When omitted, all four are returned. |
| `flat` | `true`/`false` or `1`/`0` | Return a flat `components` array instead of the nested `decomposition` tree. |

Response (abridged for `私`):

```json
{
  "isError": false,
  "detail": "",
  "result": {
    "kanji": "私",
    "composition": "left-right",
    "ids": "⿰禾厶",
    "radicals": [
      {
        "character": "禾",
        "meaning": "grain",
        "type": "radical",
        "position": "left",
        "canonicalForm": "禾",
        "kangxiRadicalNumber": 115,
        "depth": 1,
        "path": ["私", "禾"],
        "childCount": 0,
        "isTerminal": true,
        "components": []
      },
      {
        "character": "ム",
        "meaning": "katakana MU",
        "type": "radical",
        "position": "right",
        "canonicalForm": "厶",
        "variantOf": "厶",
        "kangxiRadicalNumber": 28,
        "depth": 1,
        "path": ["私", "ム"],
        "childCount": 0,
        "isTerminal": true,
        "components": []
      }
    ],
    "warnings": [],
    "unknownComponents": [],
    "kanjiInfo": {
      "character": "私",
      "meanings": ["Private", "I", "Me"],
      "readings": {
        "on": ["し"],
        "kun": ["わたくし", "わたし"],
        "nanori": []
      },
      "strokes": 7,
      "grade": 6,
      "frequency": 242,
      "jlpt": "N4",
      "wanikaniLevel": 6,
      "isJoyo": true,
      "isJinmeiyo": false
    },
    "kangxiRadical": {
      "number": 115,
      "character": "禾",
      "meaning": "grain",
      "reading": "いね",
      "strokes": 5,
      "variants": [],
      "examples": ["禾", "秋", "科"],
      "description": "A stalk of grain. 秋 (autumn) = grain + fire (burning fields). 科 (department/science)."
    },
    "explanation": "私 = 禾 (grain, left) + ム (katakana MU, right)",
    "examples": {
      "words": [
        {
          "word": "私",
          "reading": "わたし",
          "meanings": ["I", "me"],
          "common": true
        }
      ]
    },
    "source": {
      "decomposition": "Wanikani kanji component graph (curtiz-japanese-nlp), updated ...",
      "kanjiInfo": "jlpt-kanji.json (davidluzgouveia/kanji-data: KANJIDIC + Tanos JLPT) and KANJIDIC2",
      "kangxiRadicals": "KanjiTest.Online radicals dataset (https://kanjitest.online/api/radicals.json) (MIT license)",
      "structure": "cjkvi-ids ids.txt (https://github.com/cjkvi/cjkvi-ids), derived from CHISE project IDS data (CHISE project / GPLv2)"
    },
    "meta": {
      "decompositionDataUpdatedAt": "2020-09-04T19:43:40.730379Z",
      "kangxiRadicalsTotal": 214,
      "idsEntriesTotal": 2187
    },
    "decomposition": {
      "character": "私",
      "meaning": "private; I; me",
      "type": "kanji",
      "position": null,
      "depth": 0,
      "path": ["私"],
      "childCount": 2,
      "isTerminal": false,
      "components": ["..."]
    }
  }
}
```

The decomposition comes from the WaniKani component graph bundled with
`curtiz-japanese-nlp` (~2,055 kanji). Each node includes its English meaning,
`type` (`kanji`, `component`, or `radical`), component `position` from IDS
structure data (`left`, `right`, `top`, `bottom`, `outer`, `inner`, etc.),
`depth`, `path`, `childCount`, `isTerminal`, and child `components`. Repeated
components such as 木 in 林 include a `positions` array (`["left", "right"]`).
Nodes that map to a traditional Kangxi radical include `canonicalForm`,
`variants`, `variantOf` (for variants such as 氵 → 水, 忄 → 心, 讠 → 言,
扌 → 手, and 阝 → 阜/邑), and `kangxiRadicalNumber`. When `examples` is
included, component nodes also get an `examples` array of kanji using that
component.

The `kangxiRadical` field is the kanji's classical Kangxi radical from
KANJIDIC2, distinct from the WaniKani component decomposition. Meanings come
from KANJIDIC2 via `kanjidic2.xml.gz`, supplemented by
`wanikani-extra-radicals.json` (from
[fasiha/obsidian-japanese-quizzer](https://github.com/fasiha/obsidian-japanese-quizzer))
and the bundled Kangxi radical dataset for WaniKani components not present in
KANJIDIC2. Structure/positions use the filtered cjkvi-ids subset in
`apps/backend/kanji-ids.json`. `warnings` and `unknownComponents` flag missing
meanings, missing IDS data, or missing classical radical data. Unknown kanji
return `404`.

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



I want to create a japanese kanji learning web app, it should have google login, and the kanji's should be organized by JLPT levels, this app should be helpful in making people learn the kanji based on their jlpt levels and it can disect the kanji into it's components and radical and variants and will have a memory trick in english to relate to kanji and an svg animation for the memory trick for the kanji and radicals and users can add their own interpretation and request ai to generate the svg animation based on their own interpretation which other users can see and react to and upvote with a daily streak tracker and leaderboards for the ultimate kanji learning experience it will also have a profile page showing detailed learning stats and achievements. and all the features from wanikani app