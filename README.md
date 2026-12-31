# WaniKani — Curtiz Japanese NLP Example

A minimal Node.js project that analyzes Japanese sentences with
[`curtiz-japanese-nlp`](https://github.com/fasiha/curtiz-japanese-nlp).

`node.mjs` runs:

```js
curtiz.handleSentence('それは昨日のことちゃった')
```

and prints the full analysis (morphemes, bunsetsu/dependency parsing, furigana,
dictionary hits, kanji info, etc.).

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

This installs `curtiz-japanese-nlp` and its dependencies.

## Required data files

`curtiz-japanese-nlp` expects these files in the project root (they are read
relative to the script's directory because `node.mjs` changes into its own
directory before loading the package):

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
├── node.mjs
├── JmdictFurigana.json
├── jmdict-eng-3.6.2.json
├── kanjidic2.xml.gz
├── node_modules/
└── jmdict-simplified/        # generated automatically on first run
```

On the first run, `curtiz-japanese-nlp` builds a LevelDB cache in
`jmdict-simplified/` from the JMdict JSON file. This takes a few seconds and
prints progress (`... entries written`). The generated cache and the data
files are not meant to be committed.

## Run

```sh
node node.mjs
```

The script works from any working directory:

```sh
node /path/to/WaniKani/node.mjs
```

It outputs a large JSON-like object. For example, to save it to a file:

```sh
node node.mjs > result.json
```

### Optional environment variables

`curtiz-japanese-nlp` supports overriding the default data paths:

| Variable | Purpose | Default |
| --- | --- | --- |
| `JMDICT_FURIGANA` | Path to `JmdictFurigana.json` | `JmdictFurigana.json` |
| `JMDICT_SIMPLIFIED_JSON` | Path to `jmdict-eng-*.json` | Latest `jmdict-eng-*.json` in the project root |
| `JMDICT_SIMPLIFIED_LEVELDB` | Directory for the LevelDB cache | `jmdict-simplified` |

Example:

```sh
JMDICT_SIMPLIFIED_JSON=./jmdict-eng-3.6.2.json node node.mjs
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
  database at a time. Wait for the other `node.mjs` / Curtiz server process to
  finish, or stop it, then retry.
- **First run appears to hang after printing `... entries written`** — it is
  building the `jmdict-simplified/` cache. Let it finish; subsequent runs are
  fast.
- **Cache seems corrupted** — stop any running process, delete the
  `jmdict-simplified/` directory, and rerun `node node.mjs` to rebuild it.
