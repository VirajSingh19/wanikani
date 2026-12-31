const Controller = require("./Controller");
const JapaneseNlp = require("../lib/japanese");
const logger = require("../lib/logger");

class KanjiController extends Controller {
  /**
   * Break a kanji into its component/radical tree with English meanings.
   * @param {string} kanji
   * @returns {Promise<Object>}
   */
  static async getRadicals(kanji) {
    if ([...kanji].length !== 1) {
      throw Controller.sampleError(
        "`kanji` must be a single character",
        "Invalid kanji parameter",
        Controller.getStatusCodes()["Bad Request"]
      );
    }

    try {
      const result = await JapaneseNlp.getKanjiRadicals(kanji);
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
