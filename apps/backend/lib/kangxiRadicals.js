const data = require("../kangxi-radicals.json");

/**
 * List all 214 Kangxi radicals with their English meanings.
 * @returns {{number: number, character: string, meaning: string|null}[]}
 */
function listRadicals() {
  const radicals = Array.isArray(data) ? data : data.radicals || [];

  return radicals.map((radical) => ({
    number: radical.number ?? radical.id,
    character: radical.character ?? radical.radical,
    meaning: radical.meaning ?? null,
  }));
}

module.exports = {
  listRadicals,
};
