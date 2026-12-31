const fs = require("node:fs");
const JlptKanji = require("./jlptKanji");
const Kangxi = require("./kanjiRadicals");

const rawData = require("../kangxi-radicals.json");
const radicals = Array.isArray(rawData) ? rawData : rawData.radicals || [];

const graphPath = require.resolve(
  "curtiz-japanese-nlp/wanikani-kanji-graph.json"
);
const { metadata: graphMetadata, ...kanjiGraph } = JSON.parse(
  fs.readFileSync(graphPath, "utf8")
);

const OPTIONAL_FIELDS = [
  "reading",
  "strokes",
  "variants",
  "examples",
  "description",
  "stats",
  "url",
];

const VARIANT_NICKNAME_FALLBACKS = {
  "亻": "にんべん",
  "𠆢": "ひとやね",
  "刂": "りっとう",
  "忄": "りっしんべん",
  "⺗": "したごころ",
  "攵": "のぶん",
  "氵": "さんずい",
  "氺": "したみず",
  "灬": "れっか",
  "爫": "つめかんむり",
  "牜": "うしへん",
  "犭": "けものへん",
  "王": "たまへん",
  "礻": "しめすへん",
  "⺮": "たけかんむり",
  "糹": "いとへん",
  "罒": "あみめ",
  "⺲": "あみめ",
  "艹": "くさかんむり",
  "衤": "ころもへん",
  "訁": "ごんべん",
  "辶": "しんにょう",
  "釒": "かねへん",
  "门": "もんがまえ",
  "飠": "しょくへん",
};

const VARIANT_POSITION_FALLBACKS = {
  "亻": "left",
  "𠆢": "top",
  "刂": "right",
  "忄": "left",
  "⺗": "bottom",
  "攵": "right",
  "氺": "bottom",
  "爫": "top",
  "牜": "left",
  "罒": "top",
  "⺲": "top",
  "艹": "top",
  "辶": "outer",
  "门": "outer",
  "⺮": "top",
  "礻": "left",
  "衤": "left",
  "糹": "left",
  "釒": "left",
  "訁": "left",
  "犭": "left",
  "王": "left",
  "片": "left",
  "飠": "left",
  "川": "right",
};

function radicalNumber(radical) {
  return radical.number ?? radical.id;
}

function radicalCharacter(radical) {
  return radical.character ?? radical.radical;
}

function radicalDescription(radical) {
  return radical.description ?? radical.desc ?? null;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractNicknameFromDescription(radical, variant) {
  const description = radicalDescription(radical);
  if (!description) return null;

  const pattern = new RegExp(`${escapeRegExp(variant)}\\s*[（(]([^）)]+)[）)]`);
  const match = pattern.exec(description);
  if (!match) return null;

  const candidate = match[1].trim();
  // Only treat Japanese kana readings as nicknames, not English glosses such
  // as "(one-sided)" or "(river)".
  return /^[\u3040-\u30ff\u31f0-\u31ffー・\s]+$/.test(candidate)
    ? candidate
    : null;
}

function getVariantNickname(radical, variant) {
  const fromDescription = extractNicknameFromDescription(radical, variant);
  if (fromDescription) return fromDescription;

  const number = radicalNumber(radical);
  if (variant === "月" && number === 130) return "にくづき";
  if (variant === "阝") {
    if (number === 170) return "こざとへん";
    if (number === 163) return "おおざと";
  }

  return VARIANT_NICKNAME_FALLBACKS[variant] || null;
}

function inferPositionFromDescription(radical, variant) {
  const description = radicalDescription(radical);
  if (!description) return null;
  const index = description.indexOf(variant);
  if (index === -1) return null;

  const nearby = description
    .slice(Math.max(0, index - 40), index + 40)
    .toLowerCase();

  if (/\bleft\b/.test(nearby)) return "left";
  if (/\bright\b/.test(nearby)) return "right";
  if (/\btop\b/.test(nearby)) return "top";
  if (/\bbottom\b/.test(nearby)) return "bottom";
  if (/\bouter\b/.test(nearby)) return "outer";
  return null;
}

function getVariantPositionFallback(radical, variant) {
  const number = radicalNumber(radical);
  if (variant === "月" && number === 130) return "bottom";
  if (variant === "阝") {
    if (number === 170) return "left";
    if (number === 163) return "right";
  }
  return (
    inferPositionFromDescription(radical, variant) ||
    VARIANT_POSITION_FALLBACKS[variant] ||
    null
  );
}

let usageIndex = null;

function getUsageIndex() {
  if (usageIndex) return usageIndex;

  const kanjiByRadical = new Map();
  const positionsByChar = new Map();

  function addPositionCount(character, position) {
    if (!positionsByChar.has(character)) positionsByChar.set(character, new Map());
    const counts = positionsByChar.get(character);
    counts.set(position, (counts.get(position) || 0) + 1);
  }

  function addRadicalKanji(number, kanji) {
    if (!kanjiByRadical.has(number)) kanjiByRadical.set(number, new Set());
    kanjiByRadical.get(number).add(kanji);
  }

  function collectIdsLeafPositions(node) {
    if (!node) return;
    if (!node.operator) {
      return;
    }
    const operator = Kangxi.IDS_OPERATORS[node.operator];
    if (!operator) return;
    node.children.forEach((child, index) => {
      const position = operator.positions[index] || null;
      if (child.operator) {
        collectIdsLeafPositions(child);
      } else if (child.character && position) {
        addPositionCount(child.character, position);
      }
    });
  }

  for (const kanji of Object.keys(kanjiGraph)) {
    const idsInfo = Kangxi.getIdsInfo(kanji);
    const positionMap = idsInfo?.positions || null;

    // Use the actual IDS leaves (not the alias-expanded position map) so a
    // variant like 亻 only records positions where 亻 itself occurs.
    collectIdsLeafPositions(idsInfo?.parsed);

    // Include the kanji itself when it is the canonical radical glyph.
    const rootMatch = Kangxi.getKangxiMatch(kanji);
    if (rootMatch) addRadicalKanji(rootMatch.radical.number, kanji);

    const walk = (character, ancestors) => {
      const rawComponents = kanjiGraph[character];
      if (!Array.isArray(rawComponents)) return;

      const seen = new Set();
      for (const child of rawComponents) {
        if (child === character || ancestors.has(child) || seen.has(child)) {
          continue;
        }
        seen.add(child);

        const positions = Kangxi.getPositionsForCharacter(child, positionMap);
        const position =
          positions.length === 0
            ? null
            : positions.length === 1
              ? positions[0]
              : positions.join("/");
        const match = Kangxi.getKangxiMatch(child, position);
        if (match) addRadicalKanji(match.radical.number, kanji);

        const nextAncestors = new Set(ancestors);
        nextAncestors.add(child);
        walk(child, nextAncestors);
      }
    };

    walk(kanji, new Set([kanji]));
  }

  usageIndex = { kanjiByRadical, positionsByChar };
  return usageIndex;
}

function normalizeInclude(include) {
  const tokens = new Set();
  if (include == null) return tokens;

  const list = Array.isArray(include)
    ? include
    : typeof include === "string"
      ? include.split(",")
      : [];

  for (const rawToken of list) {
    const token = String(rawToken).trim().toLowerCase();
    if (!token) continue;
    if (token === "full" || token === "all") {
      for (const field of OPTIONAL_FIELDS) tokens.add(field);
      continue;
    }
    if (OPTIONAL_FIELDS.includes(token)) tokens.add(token);
  }

  return tokens;
}

function toPositiveInteger(value) {
  if (value == null) return null;
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function toNonNegativeInteger(value) {
  if (value == null) return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : null;
}

function summarizeKanji(kanji) {
  const entry = JlptKanji.getKanji(kanji);
  if (!entry) return { kanji };

  return {
    kanji,
    meanings: entry.meanings || [],
    strokes: entry.strokes ?? null,
    grade: entry.grade ?? null,
    frequency: entry.frequency ?? null,
    jlpt: entry.jlpt ?? null,
    wanikaniLevel: entry.wanikaniLevel ?? null,
  };
}

function compareByFrequency(a, b) {
  const entryA = JlptKanji.getKanji(a);
  const entryB = JlptKanji.getKanji(b);
  const frequencyA = entryA?.frequency ?? Number.MAX_SAFE_INTEGER;
  const frequencyB = entryB?.frequency ?? Number.MAX_SAFE_INTEGER;
  if (frequencyA !== frequencyB) return frequencyA - frequencyB;
  const levelA = entryA?.wanikaniLevel ?? Number.MAX_SAFE_INTEGER;
  const levelB = entryB?.wanikaniLevel ?? Number.MAX_SAFE_INTEGER;
  if (levelA !== levelB) return levelA - levelB;
  return a.localeCompare(b);
}

function buildVariants(radical) {
  const variants = Array.isArray(radical.variants) ? radical.variants : [];
  if (variants.length === 0) return [];

  const usage = getUsageIndex();
  const number = radicalNumber(radical);

  return variants.map((variant) => {
    const entry = { character: variant };

    const counts = usage.positionsByChar.get(variant);
    let positions = counts
      ? [...counts.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([position]) => position)
      : [];

    // Some glyphs (e.g. 阝) are variants of multiple Kangxi radicals and need
    // their component position to identify the right one.
    if (positions.length > 1) {
      const mappedNumbers = new Set(
        positions
          .map((position) => Kangxi.getKangxiMatch(variant, position)?.radical.number)
          .filter((mapped) => mapped != null)
      );
      if (mappedNumbers.size > 1) {
        const matching = positions.filter(
          (position) =>
            Kangxi.getKangxiMatch(variant, position)?.radical.number === number
        );
        if (matching.length > 0) positions = matching;
      }
    }

    if (positions.length === 0) {
      const fallback = getVariantPositionFallback(radical, variant);
      if (fallback) positions = [fallback];
    }

    entry.position =
      positions.length === 0
        ? null
        : positions.length === 1
          ? positions[0]
          : positions.join("/");
    if (positions.length > 1) entry.positions = positions;

    const nickname = getVariantNickname(radical, variant);
    if (nickname) entry.nickname = nickname;

    return entry;
  });
}

function buildStats(radical) {
  const number = radicalNumber(radical);
  const usage = getUsageIndex();
  const usingKanji = usage.kanjiByRadical.get(number) || new Set();

  const jlptCounts = {};
  let earliestWanikaniLevel = null;
  for (const kanji of usingKanji) {
    const entry = JlptKanji.getKanji(kanji);
    if (!entry) continue;
    if (entry.jlpt) {
      jlptCounts[entry.jlpt] = (jlptCounts[entry.jlpt] || 0) + 1;
    }
    if (
      entry.wanikaniLevel != null &&
      (earliestWanikaniLevel == null ||
        entry.wanikaniLevel < earliestWanikaniLevel)
    ) {
      earliestWanikaniLevel = entry.wanikaniLevel;
    }
  }
  const jlptBreakdown = {};
  for (const level of JlptKanji.LEVELS) {
    if (jlptCounts[level]) jlptBreakdown[level] = jlptCounts[level];
  }

  const topKanji = [...usingKanji]
    .sort(compareByFrequency)
    .slice(0, 5)
    .map(summarizeKanji);

  return {
    usedInKanji: usingKanji.size,
    topKanji,
    jlptBreakdown,
    earliestWanikaniLevel,
  };
}

function matchesSearch(radical, query) {
  if (!query) return true;

  const variants = Array.isArray(radical.variants) ? radical.variants : [];
  const searchable = [
    radicalCharacter(radical),
    radical.meaning,
    radical.reading,
    radicalDescription(radical),
    ...variants,
    ...variants.map((variant) => getVariantNickname(radical, variant)),
  ];

  return searchable.some(
    (value) =>
      typeof value === "string" && value.toLowerCase().includes(query)
  );
}

function matchesStrokes(radical, options) {
  const strokes = radical.strokes;
  if (strokes == null) {
    return (
      options.strokes == null &&
      options.minStrokes == null &&
      options.maxStrokes == null
    );
  }
  if (options.strokes != null && strokes !== options.strokes) return false;
  if (options.minStrokes != null && strokes < options.minStrokes) return false;
  if (options.maxStrokes != null && strokes > options.maxStrokes) return false;
  return true;
}

function enrichRadical(radical, include) {
  const number = radicalNumber(radical);
  const character = radicalCharacter(radical);
  const entry = {
    number,
    character,
    meaning: radical.meaning ?? null,
  };

  if (include.has("reading")) entry.reading = radical.reading ?? null;
  if (include.has("strokes")) entry.strokes = radical.strokes ?? null;
  if (include.has("description")) {
    entry.description = radicalDescription(radical);
  }
  if (include.has("variants")) entry.variants = buildVariants(radical);
  if (include.has("examples")) {
    const examples = Array.isArray(radical.examples) ? radical.examples : [];
    entry.examples = examples.map(summarizeKanji);
  }
  if (include.has("stats")) entry.stats = buildStats(radical);
  if (include.has("url")) {
    entry.url = `/api/v1/kanji/${encodeURIComponent(character)}/radicals`;
  }

  return entry;
}

/**
 * Query the 214 Kangxi radicals with optional enrichment, filtering and
 * pagination.
 * @param {Object} [options]
 * @param {string|string[]} [options.include]
 * @param {string} [options.q]
 * @param {number} [options.strokes]
 * @param {number} [options.minStrokes]
 * @param {number} [options.maxStrokes]
 * @param {number} [options.limit]
 * @param {number} [options.offset]
 * @returns {{result: Object[], meta: {total: number, returned: number, offset: number, limit: number|null}}}
 */
function queryRadicals(options = {}) {
  const include = normalizeInclude(options.include);
  const query =
    typeof options.q === "string" && options.q.trim() !== ""
      ? options.q.trim().toLowerCase()
      : null;
  const normalized = {
    q: query,
    strokes: toPositiveInteger(options.strokes),
    minStrokes: toPositiveInteger(options.minStrokes),
    maxStrokes: toPositiveInteger(options.maxStrokes),
    limit: toPositiveInteger(options.limit),
    offset: toNonNegativeInteger(options.offset) ?? 0,
  };

  const filtered = radicals
    .filter(
      (radical) =>
        matchesSearch(radical, normalized.q) &&
        matchesStrokes(radical, normalized)
    )
    .sort((a, b) => radicalNumber(a) - radicalNumber(b));

  const total = filtered.length;
  const start = normalized.offset;
  const end =
    normalized.limit != null ? start + normalized.limit : filtered.length;
  const page = filtered.slice(start, end);

  return {
    result: page.map((radical) => enrichRadical(radical, include)),
    meta: {
      total,
      returned: page.length,
      offset: normalized.offset,
      limit: normalized.limit,
      graphDataUpdatedAt: graphMetadata?.data_updated_at || null,
    },
  };
}

/**
 * List all 214 Kangxi radicals, optionally enriched.
 * @param {Object} [options]
 * @returns {Object[]}
 */
function listRadicals(options = {}) {
  return queryRadicals(options).result;
}

module.exports = {
  OPTIONAL_FIELDS,
  listRadicals,
  queryRadicals,
};
