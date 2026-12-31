# WaniKani — Curtiz Japanese NLP Example

A minimal Node.js project that analyzes Japanese sentences with
[`curtiz-japanese-nlp`](https://github.com/fasiha/curtiz-japanese-nlp).

The Express API is structured using an Express boilerplate layout (`app.js`,
auto-loaded `api/routes`, `controllers`, `lib`, and `startup`) and exposes
`curtiz.handleSentence()` over HTTP, returning the full analysis (morphemes,
bunsetsu/dependency parsing, furigana, dictionary hits, kanji info, etc.).

## Prerequisites

- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) (tested with Node 22) and npm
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

From the project root:

```sh
npm install
```

This installs `curtiz-japanese-nlp`, Express, CORS, AJV, Lodash, Winston,
dotenv, and their dependencies.

## Required data files

`curtiz-japanese-nlp` expects these files in the project root (paths are
resolved relative to the project root because `app.js` and `lib/japanese.js`
change into the project directory before loading the package):

1. **JMdict-Simplified** — download `jmdict-eng-*.json` from the
   [JMdict-Simplified releases](https://github.com/scriptin/jmdict-simplified/releases)
   and place it here as `jmdict-eng-3.6.2.json` (any `jmdict-eng-*.json`
   works; the lexicographically latest one is used).
2. **JMdict-Furigana** — download `JmdictFurigana.json.gz` from the
   [JmdictFurigana releases](https://github.com/Doublevil/JmdictFurigana/releases),
   unzip it, and place `JmdictFurigana.json` in the project root.
3. **KANJIDIC2** — `kanjidic2.xml.gz` from the
   [KANJIDIC Project](http://www.edrdg.org/wiki/index.php/KANJIDIC_Project).
   This file is already included in the repository.

Expected layout:

```text
.
├── app.js                         # Express app entry point
├── api/
│   ├── app.js                     # Auto-loads route files
│   └── routes/v1/
│       ├── sentence/get.js        # GET  /api/v1/sentence/:sentence
│       ├── sentence/post.js       # POST /api/v1/sentence
│       └── kanji/radicals/get.js  # GET  /api/v1/kanji/:kanji/radicals
├── controllers/
│   ├── Controller.js
│   ├── JapaneseController.js
│   └── KanjiController.js
├── lib/
│   ├── japanese.js                # Curtiz/KANJIDIC data + NLP helpers
│   ├── routeUtil.js               # AJV validation + response helper
│   ├── response.js
│   ├── errorHandler.js
│   ├── ApiError.js
│   ├── addFormat.js
│   └── logger.js
├── startup/
│   ├── index.js
│   └── initNlp.js                 # Loads/validates NLP data on startup
├── .env / .env.example
├── JmdictFurigana.json
├── wanikani-extra-radicals.json
├── jmdict-eng-3.6.2.json
├── kanjidic2.xml.gz
├── node_modules/
└── jmdict-simplified/             # generated automatically on first run
```

On the first run, `curtiz-japanese-nlp` builds a LevelDB cache in
`jmdict-simplified/` from the JMdict JSON file. This takes a few seconds and
prints progress (`... entries written`). The generated cache and the data
files are not meant to be committed.

## Run

Copy/configure `.env` if needed:

```sh
cp .env.example .env
```

Then start the server:

```sh
npm start
# or
node app.js
```

The server listens on `http://127.0.0.1:3000` by default. It works from any
working directory:

```sh
node /path/to/WaniKani/app.js
```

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

`.env` is loaded automatically from the project root (see `.env.example`).

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP server port | `3000` |
| `HOST` | HTTP server bind address | `127.0.0.1` |
| `JMDICT_FURIGANA` | Path to `JmdictFurigana.json` | `JmdictFurigana.json` |
| `JMDICT_SIMPLIFIED_JSON` | Path to `jmdict-eng-*.json` | Latest `jmdict-eng-*.json` in the project root |
| `JMDICT_SIMPLIFIED_LEVELDB` | Directory for the LevelDB cache | `jmdict-simplified` |

Example:

```sh
PORT=8080 JMDICT_SIMPLIFIED_JSON=./jmdict-eng-3.6.2.json npm start
```

## Troubleshooting

- **`Kanjidic2 missing`** — `kanjidic2.xml.gz` is not in the directory where
  the package is looking. Make sure it exists in the project root.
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
  building the `jmdict-simplified/` cache during startup. Let it finish;
  subsequent runs are fast.
- **Cache seems corrupted** — stop any running process, delete the
  `jmdict-simplified/` directory, and rerun `npm start` to rebuild it.
