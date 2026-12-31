const fs = require("node:fs");
const path = require("node:path");
const JlptKanji = require("./jlptKanji");
const Kangxi = require("./kanjiRadicals");

// curtiz-japanese-nlp resolves its data files relative to process.cwd().
const ROOT_DIR = path.resolve(__dirname, "..");
process.chdir(ROOT_DIR);

const curtiz = require("curtiz-japanese-nlp");
const kanjidicModule = require("curtiz-japanese-nlp/kanjidic.js");

const kanjiGraphPath = require.resolve("curtiz-japanese-nlp/wanikani-kanji-graph.json");
const { metadata: kanjiGraphMetadata, ...kanjiComponents } = JSON.parse(
  fs.readFileSync(kanjiGraphPath, "utf8")
);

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

const DEFAULT_INCLUDES = ["kanji", "kangxi", "explanation", "examples"];

const componentToKanji = new Map();
for (const [kanji, components] of Object.entries(kanjiComponents)) {
  for (const component of components) {
    if (component === kanji) continue;
    if (!componentToKanji.has(component)) componentToKanji.set(component, new Set());
    componentToKanji.get(component).add(kanji);
  }
}

const exampleKanjiCache = new Map();
const exampleWordsCache = new Map();

let kanjidic = null;

function normalizeKanjidicCharacter(character) {
  const literal = character.literal?.[0] || null;
  const readingMeaning = character.reading_meaning?.[0];
  const rmgroup = readingMeaning?.rmgroup?.[0] || {};
  const japaneseReadings = (rmgroup.reading || []).filter((reading) =>
    reading?.$?.r_type?.startsWith("ja")
  );
  const on = japaneseReadings
    .filter((reading) => reading.$.r_type === "ja_on")
    .map((reading) => reading._);
  const kun = japaneseReadings
    .filter((reading) => reading.$.r_type === "ja_kun")
    .map((reading) => reading._);
  const meanings = (rmgroup.meaning || []).filter(
    (meaning) => typeof meaning === "string"
  );
  const nanori = readingMeaning?.nanori || [];

  const radicalValues = character.radical?.[0]?.rad_value || [];
  const classicalRadical =
    radicalValues.find((radical) => radical?.$?.rad_type === "classical") ||
    radicalValues[0];
  const radical =
    classicalRadical?._ != null ? Number(classicalRadical._) : null;

  const misc = character.misc?.[0] || {};
  const grade = misc.grade?.[0] != null ? Number(misc.grade[0]) : null;
  const strokeCount =
    misc.stroke_count?.[0] != null ? Number(misc.stroke_count[0]) : null;
  const frequency = misc.freq?.[0] != null ? Number(misc.freq[0]) : null;

  return {
    literal,
    readings: japaneseReadings.map((reading) => reading._),
    on,
    kun,
    meanings,
    nanori,
    radical,
    grade,
    strokeCount,
    frequency,
  };
}

const ready = Promise.all([
  curtiz.jmdictPromise,
  curtiz.jmdictFuriganaPromise,
  kanjidicModule.setup(),
]).then(([, , kanjidicData]) => {
  kanjidic = {};
  for (const character of kanjidicData.character || []) {
    const normalized = normalizeKanjidicCharacter(character);
    if (normalized.literal) kanjidic[normalized.literal] = normalized;
  }
  return true;
});

function getMeaning(character, position = null) {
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

  const kangxi = Kangxi.getKangxiMatch(character, position);
  if (kangxi?.radical?.meaning) return kangxi.radical.meaning;

  return null;
}

function getExampleKanji(character, limit = 5, position = null) {
  const cacheKey = position ? `${character}\u0000${position}` : character;
  if (exampleKanjiCache.has(cacheKey)) return exampleKanjiCache.get(cacheKey);

  const examples = [];
  const seen = new Set();

  function addExample(candidate) {
    if (typeof candidate !== "string") return;
    if ([...candidate].length !== 1) return;
    if (candidate === character || seen.has(candidate)) return;
    seen.add(candidate);
    examples.push(candidate);
  }

  const kangxi = Kangxi.getKangxiMatch(character, position);
  if (kangxi) {
    for (const example of kangxi.radical.examples) addExample(example);
  }

  const candidateComponents = [character];
  if (kangxi) {
    candidateComponents.push(
      kangxi.canonicalForm,
      kangxi.radical.character,
      ...kangxi.radical.variants
    );
  }

  for (const candidate of candidateComponents) {
    const kanjiSet = componentToKanji.get(candidate);
    if (!kanjiSet) continue;
    const sorted = [...kanjiSet].sort((a, b) => {
      const frequencyA = JlptKanji.getKanji(a)?.frequency ?? Number.MAX_SAFE_INTEGER;
      const frequencyB = JlptKanji.getKanji(b)?.frequency ?? Number.MAX_SAFE_INTEGER;
      return frequencyA - frequencyB || a.localeCompare(b);
    });
    for (const kanji of sorted) addExample(kanji);
  }

  const result = examples.slice(0, limit);
  exampleKanjiCache.set(cacheKey, result);
  return result;
}

function buildKanjiInfo(kanji, kanjidicEntry) {
  const jlptEntry = JlptKanji.getKanji(kanji);
  const grade = jlptEntry?.grade ?? kanjidicEntry?.grade ?? null;

  return {
    character: kanji,
    meanings: jlptEntry?.meanings ?? kanjidicEntry?.meanings ?? [],
    readings: {
      on: jlptEntry?.readings?.on ?? kanjidicEntry?.on ?? [],
      kun: jlptEntry?.readings?.kun ?? kanjidicEntry?.kun ?? [],
      nanori: kanjidicEntry?.nanori ?? [],
    },
    strokes: jlptEntry?.strokes ?? kanjidicEntry?.strokeCount ?? null,
    grade,
    frequency: jlptEntry?.frequency ?? kanjidicEntry?.frequency ?? null,
    jlpt: jlptEntry?.jlpt ?? null,
    wanikaniLevel: jlptEntry?.wanikaniLevel ?? null,
    isJoyo: grade != null && grade >= 1 && grade <= 8,
    isJinmeiyo: grade === 9 || grade === 10,
  };
}

function getNodeType(character, node, depth) {
  if (depth === 0) return "kanji";
  const kangxi = Kangxi.getKangxiMatch(character, node.position);
  if (kangxi && node.components.length === 0) return "radical";
  if (Object.prototype.hasOwnProperty.call(kanjiComponents, character)) {
    return "kanji";
  }
  if (kangxi) return "radical";
  return "component";
}

function decorateNode(node, includeExamples) {
  const kangxi = Kangxi.getKangxiMatch(node.character, node.position);
  if (kangxi) {
    node.canonicalForm = kangxi.canonicalForm;
    if (kangxi.isVariant) {
      node.variantOf = kangxi.canonicalForm;
    }
    if (kangxi.radical.variants.length > 0) {
      node.variants = [...kangxi.radical.variants];
    }
    if (node.depth > 0) {
      node.kangxiRadicalNumber = kangxi.radical.number;
    }
  }

  if (includeExamples && node.depth > 0) {
    const examples = getExampleKanji(node.character, 5, node.position);
    if (examples.length > 0) node.examples = examples;
  }
}

function buildComponentTree(character, ancestors = new Set(), context = {}) {
  const {
    positionMap = null,
    path: parentPath = [],
    depth = 0,
    includeExamples = true,
  } = context;

  const nextAncestors = new Set(ancestors);
  nextAncestors.add(character);

  const direct = Array.isArray(kanjiComponents[character])
    ? kanjiComponents[character]
    : [];
  const seen = new Set();
  const nodePath = [...parentPath, character];
  const components = [];
  for (const child of direct) {
    // The graph uses self-references for atomic characters/radicals.
    if (child === character || nextAncestors.has(child) || seen.has(child)) {
      continue;
    }
    seen.add(child);
    components.push(
      buildComponentTree(child, nextAncestors, {
        positionMap,
        path: nodePath,
        depth: depth + 1,
        includeExamples,
      })
    );
  }

  const positions =
    depth === 0 ? [] : Kangxi.getPositionsForCharacter(character, positionMap);
  const position =
    positions.length === 0
      ? null
      : positions.length === 1
        ? positions[0]
        : positions.join("/");
  const node = {
    character,
    meaning: getMeaning(character, position),
    type: null,
    position,
    depth,
    path: nodePath,
    childCount: components.length,
    isTerminal: components.length === 0,
    components,
  };
  if (positions.length > 1) node.positions = positions;

  node.type = getNodeType(character, node, depth);
  decorateNode(node, includeExamples);
  return node;
}

function walkTree(node, visit) {
  visit(node);
  for (const child of node.components) walkTree(child, visit);
}

function collectRadicals(node, radicals = [], seen = new Set()) {
  if (node.components.length === 0) {
    if (!seen.has(node.character)) {
      seen.add(node.character);
      radicals.push(node);
    }
    return radicals;
  }
  for (const child of node.components) {
    collectRadicals(child, radicals, seen);
  }
  return radicals;
}

function limitTreeDepth(node, maxDepth, currentDepth = 0) {
  const copy = { ...node };
  if (currentDepth >= maxDepth) {
    copy.components = [];
    if (node.components.length > 0) copy.truncated = true;
    return copy;
  }
  copy.components = node.components.map((child) =>
    limitTreeDepth(child, maxDepth, currentDepth + 1)
  );
  return copy;
}

function collectFlatComponents(node) {
  const components = [];
  function walk(current) {
    for (const child of current.components) {
      const { components: _children, ...rest } = child;
      components.push(rest);
      walk(child);
    }
  }
  walk(node);
  return components;
}

function shortMeaning(node) {
  if (!node.meaning) return null;
  return node.meaning.split(";")[0].trim() || null;
}

function buildExplanation(node) {
  if (!node.components || node.components.length === 0) {
    const meaning = shortMeaning(node);
    return meaning ? `${node.character} (${meaning})` : node.character;
  }

  const children = node.components.map((child) => {
    const meaning = shortMeaning(child);
    const details = [];
    if (meaning) details.push(meaning);
    if (child.position) details.push(child.position);
    const label =
      details.length > 0
        ? `${child.character} (${details.join(", ")})`
        : child.character;
    if (child.components?.length > 0) {
      return `${label} [${buildExplanation(child)}]`;
    }
    return label;
  });

  return `${node.character} = ${children.join(" + ")}`;
}

function formatExampleWord(word, kanji) {
  const kanjiEntries = word.kanji || [];
  const kanaEntries = word.kana || [];
  const matchingKanji = kanjiEntries.filter((entry) =>
    entry.text.includes(kanji)
  );
  const kanjiEntry =
    matchingKanji.find((entry) => entry.common) ||
    matchingKanji[0] ||
    kanjiEntries.find((entry) => entry.common) ||
    kanjiEntries[0];
  const kanaEntry = kanaEntries.find((entry) => entry.common) || kanaEntries[0];

  const meanings = [];
  for (const sense of word.sense || []) {
    for (const gloss of sense.gloss || []) {
      if (gloss.lang !== "eng" || !gloss.text) continue;
      if (!meanings.includes(gloss.text)) meanings.push(gloss.text);
      if (meanings.length >= 3) break;
    }
    if (meanings.length >= 3) break;
  }

  const common = kanjiEntry
    ? Boolean(kanjiEntry.common)
    : Boolean(kanaEntry?.common);

  return {
    word: kanjiEntry?.text || kanaEntry?.text || "",
    reading: kanaEntry?.text || "",
    meanings,
    common,
  };
}

function collectIndexedIds(db, prefix, limit) {
  return new Promise((resolve, reject) => {
    const values = [];
    const stream = db.createValueStream({
      gte: prefix,
      lt: `${prefix}\uFE0F`,
      valueAsBuffer: false,
      limit,
    });
    stream.on("data", (value) => values.push(value));
    stream.on("error", reject);
    stream.on("end", () => resolve(values));
    stream.on("close", () => resolve(values));
  });
}

async function getExampleWords(kanji, limit = 5) {
  if (exampleWordsCache.has(kanji)) return exampleWordsCache.get(kanji);

  const promise = (async () => {
    const { db } = await curtiz.jmdictPromise;
    // curtiz builds the JMdict LevelDB with partial indexes omitted, so use
    // the kanji-form prefix index for words beginning with this kanji.
    const ids = await collectIndexedIds(db, `indexes/kanji/${kanji}`, 200);
    const uniqueIds = [...new Set(ids)];
    const words = await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const raw = await db.get(`raw/words/${id}`, { asBuffer: false });
          return JSON.parse(raw);
        } catch (err) {
          return null;
        }
      })
    );

    const examples = [];
    const seen = new Set();
    for (const word of words) {
      if (!word) continue;
      if (
        !(word.kanji || []).some((entry) => entry.text.includes(kanji))
      ) {
        continue;
      }
      const example = formatExampleWord(word, kanji);
      const key = `${example.word}\u0000${example.reading}`;
      if (seen.has(key)) continue;
      seen.add(key);
      examples.push(example);
    }

    examples.sort((a, b) => {
      if (a.common !== b.common) return a.common ? -1 : 1;
      if (a.word.length !== b.word.length) {
        return a.word.length - b.word.length;
      }
      const aStarts = a.word.startsWith(kanji) ? 0 : 1;
      const bStarts = b.word.startsWith(kanji) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return a.word.localeCompare(b.word);
    });

    const results = [];
    const seenWords = new Set();
    for (const example of examples) {
      if (seenWords.has(example.word)) continue;
      seenWords.add(example.word);
      results.push(example);
      if (results.length >= limit) break;
    }
    return results;
  })();

  exampleWordsCache.set(kanji, promise);
  try {
    return await promise;
  } catch (err) {
    exampleWordsCache.delete(kanji);
    throw err;
  }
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
 * @param {Object} [options]
 * @param {number} [options.depth]
 * @param {string[]} [options.include]
 * @param {boolean} [options.flat]
 * @returns {Promise<Object|null>}
 */
async function getKanjiRadicals(kanji, options = {}) {
  await ready;
  if (!Object.prototype.hasOwnProperty.call(kanjiComponents, kanji)) return null;

  const include =
    Array.isArray(options.include) && options.include.length > 0
      ? new Set(options.include)
      : new Set(DEFAULT_INCLUDES);
  const includeExamples = include.has("examples");
  const requestedDepth =
    options.depth != null ? Number(options.depth) : null;
  const depth =
    Number.isInteger(requestedDepth) && requestedDepth > 0
      ? requestedDepth
      : null;
  const flat = Boolean(options.flat);

  const idsInfo = Kangxi.getIdsInfo(kanji);
  const positionMap = idsInfo?.positions ?? null;

  const fullDecomposition = buildComponentTree(kanji, new Set(), {
    positionMap,
    includeExamples,
  });
  const radicals = collectRadicals(fullDecomposition);
  const decomposition =
    depth != null ? limitTreeDepth(fullDecomposition, depth) : fullDecomposition;

  const unknownComponents = [];
  const seenUnknown = new Set();
  walkTree(fullDecomposition, (node) => {
    if (
      node.depth > 0 &&
      node.meaning == null &&
      !seenUnknown.has(node.character)
    ) {
      seenUnknown.add(node.character);
      unknownComponents.push(node.character);
    }
  });

  const warnings = [];
  if (unknownComponents.length > 0) {
    warnings.push(
      `No meaning found for component(s): ${unknownComponents.join(", ")}`
    );
  }
  if (!idsInfo) {
    warnings.push(`No IDS structure data available for "${kanji}"`);
  } else if (
    idsInfo.composition === "single" &&
    fullDecomposition.components.length > 0
  ) {
    warnings.push(
      `IDS structure for "${kanji}" is atomic; component positions could not be determined`
    );
  }

  const kanjidicEntry = kanjidic?.[kanji] || null;
  const kangxiRadical =
    kanjidicEntry?.radical != null
      ? Kangxi.getKangxiRadicalByNumber(kanjidicEntry.radical)
      : null;
  if (!kangxiRadical) {
    warnings.push(`No classical Kangxi radical data available for "${kanji}"`);
  }

  const updatedAt = kanjiGraphMetadata?.data_updated_at || null;
  const result = {
    kanji,
    composition: idsInfo?.composition || "unknown",
    ids: idsInfo?.ids || null,
    radicals,
    warnings,
    unknownComponents,
    source: {
      decomposition: `Wanikani kanji component graph (curtiz-japanese-nlp)${
        updatedAt ? `, updated ${updatedAt}` : ""
      }`,
      kanjiInfo:
        "jlpt-kanji.json (davidluzgouveia/kanji-data: KANJIDIC + Tanos JLPT) and KANJIDIC2",
      kangxiRadicals: `${Kangxi.kangxiData.source}${
        Kangxi.kangxiData.license
          ? ` (${Kangxi.kangxiData.license} license)`
          : ""
      }`,
      structure: `${Kangxi.idsData.source}${
        Kangxi.idsData.license ? ` (${Kangxi.idsData.license})` : ""
      }`,
    },
    meta: {
      decompositionDataUpdatedAt: updatedAt,
      kangxiRadicalsTotal: (Kangxi.kangxiData.radicals || []).length,
      idsEntriesTotal: Object.keys(Kangxi.idsData.ids || {}).length,
    },
  };

  if (include.has("kanji")) {
    result.kanjiInfo = buildKanjiInfo(kanji, kanjidicEntry);
  }
  if (include.has("kangxi")) {
    result.kangxiRadical = kangxiRadical;
  }
  if (include.has("explanation")) {
    result.explanation = buildExplanation(decomposition);
  }
  if (include.has("examples")) {
    const words = await getExampleWords(kanji);
    result.examples = { words };
    if (words.length === 0) {
      result.warnings.push(
        `No example words found in JMdict for "${kanji}"`
      );
    }
  }
  if (flat) {
    result.components = collectFlatComponents(decomposition);
  } else {
    result.decomposition = decomposition;
  }

  return result;
}

module.exports = {
  ready,
  analyzeSentence,
  getKanjiRadicals,
};
