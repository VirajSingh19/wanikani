const rawKangxiData = require("../kangxi-radicals.json");
const kangxiData = Array.isArray(rawKangxiData)
  ? { radicals: rawKangxiData }
  : rawKangxiData;
const idsData = require("../kanji-ids.json");

// Ideographic Description Characters (IDCs) used by cjkvi-ids / CHISE.
// Each entry maps an operator to its human-readable composition name and the
// positions of its operands, in order.
const IDS_OPERATORS = {
  "⿰": { type: "left-right", positions: ["left", "right"] },
  "⿱": { type: "top-bottom", positions: ["top", "bottom"] },
  "⿲": {
    type: "left-middle-right",
    positions: ["left", "middle", "right"],
  },
  "⿳": {
    type: "top-middle-bottom",
    positions: ["top", "middle", "bottom"],
  },
  "⿴": { type: "full-surround", positions: ["outer", "inner"] },
  "⿵": { type: "surround-from-above", positions: ["outer", "inner"] },
  "⿶": { type: "surround-from-below", positions: ["outer", "inner"] },
  "⿷": { type: "surround-from-left", positions: ["outer", "inner"] },
  "⿸": {
    type: "surround-from-upper-left",
    positions: ["outer", "inner"],
  },
  "⿹": {
    type: "surround-from-upper-right",
    positions: ["outer", "inner"],
  },
  "⿺": {
    type: "surround-from-lower-left",
    positions: ["outer", "inner"],
  },
  "⿻": { type: "overlay", positions: ["over", "under"] },
};

// Common Japanese component forms not covered by the Kangxi variants list.
const VARIANT_OVERRIDES = {
  "耂": "老",
  "覀": "西",
  "丬": "爿",
  "𭕄": "小",
  "讠": "言",
  "⻌": "辵",
  "⻊": "足",
  "⺼": "肉",
  "⺌": "小",
  "⺍": "小",
  "⺤": "爪",
  "⺶": "羊",
  "⺷": "羊",
  "⻗": "雨",
  "⻩": "黄",
  "⻑": "長",
  "⻒": "長",
  "⻓": "長",
  "⻔": "門",
  "⻘": "青",
  "⻙": "韋",
  "⻚": "頁",
  "⻛": "風",
  "⻜": "飛",
  "⻝": "食",
  "⻞": "食",
  "⻟": "食",
  "⻠": "食",
  "⻡": "首",
  "⻢": "馬",
  "⻣": "骨",
  "⻤": "鬼",
  "⻥": "魚",
  "⻦": "鳥",
  "⻧": "鹵",
  "⻨": "麥",
  "⻪": "黽",
  "⻫": "齊",
  "⻬": "齊",
  "⻭": "齒",
  "⻮": "齒",
  "⻯": "龍",
  "⻰": "龍",
  "⻱": "龜",
  "⻲": "龜",
  "⻳": "龜",
  "ム": "厶",
  "ｲ": "人",
  "𠂉": "人",
  "𠆢": "人",
};

// IDS sometimes uses a historical/compatibility glyph or a katakana lookalike
// where the WaniKani component graph uses the modern Japanese form. These
// aliases are only used to match component positions in IDS data.
const IDS_ALIAS_GROUPS = [
  ["巿", "市"],
  ["ハ", "八"],
  ["ト", "卜", "⺊"],
  ["ナ", "𠂇"],
  ["ヨ", "彐"],
  ["ネ", "礻"],
  ["⺌", "丷"],
];

const idsAliases = new Map();
for (const group of IDS_ALIAS_GROUPS) {
  for (const character of group) {
    idsAliases.set(
      character,
      group.filter((alias) => alias !== character)
    );
  }
}

function getCharacterAliases(character) {
  return idsAliases.get(character) || [];
}

const kangxiById = new Map();
const kangxiByChar = new Map();
const kangxiByNumber = new Map();

for (const radical of kangxiData.radicals || []) {
  const number = radical.number ?? radical.id;
  const character = radical.character ?? radical.radical;
  const entry = {
    number,
    character,
    meaning: radical.meaning || null,
    reading: radical.reading || null,
    strokes: radical.strokes ?? null,
    variants: Array.isArray(radical.variants) ? radical.variants : [],
    examples: Array.isArray(radical.examples) ? radical.examples : [],
    description: radical.description ?? radical.desc ?? null,
  };
  const match = {
    radical: entry,
    canonicalForm: entry.character,
    isVariant: false,
  };

  kangxiById.set(entry.number, entry);
  kangxiByNumber.set(entry.number, match);
  kangxiByChar.set(entry.character, match);

  for (const variant of entry.variants) {
    if (!kangxiByChar.has(variant)) {
      kangxiByChar.set(variant, {
        radical: entry,
        canonicalForm: entry.character,
        isVariant: true,
      });
    }
  }
}

for (const [variant, canonical] of Object.entries(VARIANT_OVERRIDES)) {
  if (kangxiByChar.has(variant) || !kangxiByChar.has(canonical)) continue;
  const match = kangxiByChar.get(canonical);
  kangxiByChar.set(variant, {
    radical: match.radical,
    canonicalForm: canonical,
    isVariant: true,
  });
}

// A few Kangxi radical variants are ambiguous in isolation and need their
// component position to identify the canonical radical.
const POSITION_SPECIFIC_RADICALS = {
  "阝": [
    { position: "left", radicalNumber: 170 }, // 阜 (mound)
    { position: "right", radicalNumber: 163 }, // 邑 (city)
  ],
};

const idsCache = new Map();

function getKangxiRadicalByNumber(number) {
  if (number == null || !Number.isFinite(Number(number))) return null;
  const entry = kangxiById.get(Number(number));
  if (!entry) return null;

  return {
    number: entry.number,
    character: entry.character,
    meaning: entry.meaning,
    reading: entry.reading,
    strokes: entry.strokes,
    variants: entry.variants,
    examples: entry.examples,
    description: entry.description,
  };
}

function getKangxiMatch(character, position = null) {
  const positionRules = POSITION_SPECIFIC_RADICALS[character];
  if (positionRules && position != null) {
    const positions = Array.isArray(position)
      ? position
      : String(position).split("/");
    for (const rule of positionRules) {
      if (!positions.includes(rule.position)) continue;
      const canonical = kangxiByNumber.get(rule.radicalNumber);
      if (!canonical) continue;
      return {
        radical: canonical.radical,
        canonicalForm: canonical.canonicalForm,
        isVariant: true,
      };
    }
  }

  return kangxiByChar.get(character) || null;
}

function parseIds(ids) {
  if (!ids) return null;
  const tokens = [...String(ids).replace(/\[[^\]]*\]/g, "")].filter(
    (token) => token.trim() !== ""
  );
  if (tokens.length === 0) return null;

  let index = 0;
  function parseNode() {
    if (index >= tokens.length) return null;
    const token = tokens[index++];
    const operator = IDS_OPERATORS[token];
    if (!operator) return { character: token };

    const children = [];
    for (let i = 0; i < operator.positions.length; i++) {
      const child = parseNode();
      if (!child) break;
      children.push(child);
    }
    return { operator: token, children };
  }

  return parseNode();
}

function addPosition(positionMap, character, position) {
  const keys = new Set([character, ...getCharacterAliases(character)]);

  const match = getKangxiMatch(character);
  if (match) {
    keys.add(match.canonicalForm);
    keys.add(match.radical.character);
    for (const variant of match.radical.variants) keys.add(variant);
  }

  for (const key of keys) {
    if (!positionMap.has(key)) positionMap.set(key, []);
    const positions = positionMap.get(key);
    if (!positions.includes(position)) positions.push(position);
  }
}

function buildPositionMap(parsedIds) {
  const positionMap = new Map();
  const expanded = new Set();

  function expandCharacter(character) {
    if (expanded.has(character)) return;
    expanded.add(character);

    const candidates = [character, ...getCharacterAliases(character)];
    const ids = candidates
      .map((candidate) => idsData.ids?.[candidate])
      .find(Boolean);
    if (!ids) return;
    const parsed = parseIds(ids);
    if (parsed?.operator) walk(parsed);
  }

  function walk(node) {
    if (!node || !node.operator) return;
    const operator = IDS_OPERATORS[node.operator];
    if (!operator) return;

    node.children.forEach((child, index) => {
      const position = operator.positions[index] || null;
      if (child.character) {
        if (position) addPosition(positionMap, child.character, position);
        expandCharacter(child.character);
      } else {
        walk(child);
      }
    });
  }

  walk(parsedIds);
  return positionMap;
}

function getIdsInfo(character) {
  if (idsCache.has(character)) return idsCache.get(character);

  const ids = idsData.ids?.[character] || null;
  if (!ids) {
    idsCache.set(character, null);
    return null;
  }

  const parsed = parseIds(ids);
  const composition = parsed?.operator
    ? IDS_OPERATORS[parsed.operator]?.type || "unknown"
    : "single";

  const info = {
    ids,
    parsed,
    composition,
    positions: buildPositionMap(parsed),
  };
  idsCache.set(character, info);
  return info;
}

function getPositionsForCharacter(character, positionMap) {
  if (!positionMap) return [];

  const candidates = new Set([character, ...getCharacterAliases(character)]);

  const override = VARIANT_OVERRIDES[character];
  if (override) candidates.add(override);

  const match = getKangxiMatch(character);
  if (match) {
    candidates.add(match.canonicalForm);
    candidates.add(match.radical.character);
    for (const variant of match.radical.variants) candidates.add(variant);
  }

  for (const candidate of candidates) {
    const positions = positionMap.get(candidate);
    if (positions?.length) return positions;
  }

  return [];
}

module.exports = {
  IDS_OPERATORS,
  kangxiData,
  idsData,
  getKangxiRadicalByNumber,
  getKangxiMatch,
  getIdsInfo,
  getPositionsForCharacter,
  parseIds,
};
