const Controller = require("./Controller");
const JapaneseNlp = require("../lib/japanese");
const JlptKanji = require("../lib/jlptKanji");
const KangxiRadicals = require("../lib/kangxiRadicals");
const logger = require("../lib/logger");

class KanjiController extends Controller {
  /**
   * List JLPT kanji (N1-N5), optionally filtered by level.
   * @param {string} [level]
   * @returns {Object[]}
   */
  static listKanji(level) {
    if (level == null) return JlptKanji.listKanji();

    const normalized = JlptKanji.normalizeLevel(level);
    if (!normalized) {
      throw Controller.sampleError(
        "Invalid JLPT level; expected one of N1, N2, N3, N4, N5",
        "Invalid JLPT level",
        Controller.getStatusCodes()["Bad Request"]
      );
    }

    return JlptKanji.listKanji(normalized);
  }

  /**
   * List all 214 Kangxi radicals, optionally enriched, filtered and paginated.
   * @param {Object} [options]
   * @returns {{result: Object[], meta: Object}}
   */
  static listRadicals(options = {}) {
    if (
      options.minStrokes != null &&
      options.maxStrokes != null &&
      options.minStrokes > options.maxStrokes
    ) {
      throw Controller.sampleError(
        "`minStrokes` must be less than or equal to `maxStrokes`",
        "Invalid strokes range",
        Controller.getStatusCodes()["Bad Request"]
      );
    }

    return KangxiRadicals.queryRadicals(options);
  }

  /**
   * Break a kanji into its component/radical tree with English meanings.
   * @param {string} kanji
   * @param {Object} [options]
   * @param {number} [options.depth]
   * @param {string[]} [options.include]
   * @param {boolean} [options.flat]
   * @returns {Promise<Object>}
   */
  static async getRadicals(kanji, options = {}) {
    if ([...kanji].length !== 1) {
      throw Controller.sampleError(
        "`kanji` must be a single character",
        "Invalid kanji parameter",
        Controller.getStatusCodes()["Bad Request"]
      );
    }

    try {
      const result = await JapaneseNlp.getKanjiRadicals(kanji, options);
      if (!result) {
        throw Controller.sampleError(
          `No decomposition data available for "${kanji}"`,
          "Kanji not found in bundled WaniKani component graph",
          Controller.getStatusCodes()["Not Found"]
        );
      }
      return result;
    } catch (err) {
      if (err.status !== 404) {
        logger.error("error getting kanji radicals: " + err.message);
      }
      throw err;
    }
  }
}

module.exports = KanjiController;
