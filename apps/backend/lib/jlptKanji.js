const data = require("../jlpt-kanji.json");

// Ordered from easiest (N5) to hardest (N1).
const LEVELS = ["N5", "N4", "N3", "N2", "N1"];

const allKanji = LEVELS.flatMap((level) => data.levels[level] || []);

function normalizeLevel(level) {
  if (typeof level !== "string") return null;
  const normalized = level.toUpperCase();
  return LEVELS.includes(normalized) ? normalized : null;
}

/**
 * List JLPT kanji, optionally filtered to a single N1-N5 level.
 * @param {string} [level]
 * @returns {Object[]}
 */
function listKanji(level) {
  if (level == null) return allKanji;
  const normalized = normalizeLevel(level);
  return normalized ? data.levels[normalized] || [] : [];
}

module.exports = {
  LEVELS,
  normalizeLevel,
  listKanji,
};
