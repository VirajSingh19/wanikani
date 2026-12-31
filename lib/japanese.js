const fs = require("node:fs");
const path = require("node:path");

// curtiz-japanese-nlp resolves its data files relative to process.cwd().
const ROOT_DIR = path.resolve(__dirname, "..");
process.chdir(ROOT_DIR);

const curtiz = require("curtiz-japanese-nlp");
const kanjidicModule = require("curtiz-japanese-nlp/kanjidic.js");

const kanjiGraphPath = require.resolve("curtiz-japanese-nlp/wanikani-kanji-graph.json");
const { metadata: _metadata, ...kanjiComponents } = JSON.parse(fs.readFileSync(kanjiGraphPath, "utf8"));

const extraRadicals = JSON.parse(
  fs.readFileSync(path.join(ROOT_DIR, "wanikani-extra-radicals.json"), "utf8")
);
delete extraRadicals._comment;

// Kanjidic2 sometimes only has a terse radical description (or is missing some
// radical glyphs entirely), so fill in those gaps explicitly.
const RADICAL_MEANING_OVERRIDES = {
  "禾": "grain",
  "耂": "old man radical",
  "覀": "west radical",
  "⿱𭕄冖": "top of 学/堂 (schoolhouse): ⺌ (small) over 冖 (crown)",
  "⿱亠厶": "top of 育 (raise): 亠 (lid) over 厶",
  "⿰⿱丅耳攵": "left part of 敢/厳 (daring) plus 攵 (strike)",
};

let kanjidic = null;

const ready = Promise.all([
  curtiz.jmdictPromise,
  curtiz.jmdictFuriganaPromise,
  kanjidicModule.setupSimple(),
]).then(([, , kanjidicData]) => {
  kanjidic = kanjidicData;
  return true;
});

function getMeaning(character) {
  if (RADICAL_MEANING_OVERRIDES[character]) return RADICAL_MEANING_OVERRIDES[character];

  const kdMeanings = kanjidic?.[character]?.meanings ?? [];
  if (kdMeanings.length > 0) {
    const cleaned = kdMeanings
      .map((m) => m.replace(/\s*\(no\.\s*\d+\)/i, "").trim())
      .filter(Boolean);
    // Prefer ordinary definitions over "X radical" descriptions when both exist.
    const ordinary = cleaned.filter((m) => !/\bradical\b/i.test(m));
    return (ordinary.length > 0 ? ordinary : cleaned).join("; ");
  }

  if (extraRadicals[character]) {
    return extraRadicals[character].split(";")[0].trim();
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

/**
 * Analyze a Japanese sentence.
 * @param {string} sentence
 * @param {Object} overrides
 * @param {number} nBest
 * @returns {Promise<Object[]>}
 */
async function analyzeSentence(sentence, overrides = {}, nBest = 1) {
  return curtiz.handleSentence(sentence, overrides, true, true, nBest);
}

/**
 * Return the nested decomposition and flattened radicals for a kanji.
 * @param {string} kanji
 * @returns {Promise<Object|null>}
 */
async function getKanjiRadicals(kanji) {
  await ready;
  if (!Object.prototype.hasOwnProperty.call(kanjiComponents, kanji)) return null;

  const decomposition = buildComponentTree(kanji);
  return {
    kanji,
    decomposition,
    radicals: collectRadicals(decomposition),
  };
}

module.exports = {
  ready,
  analyzeSentence,
  getKanjiRadicals,
};
