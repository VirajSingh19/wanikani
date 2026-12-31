const Controller = require("./Controller");
const JapaneseNlp = require("../lib/japanese");
const logger = require("../lib/logger");

class JapaneseController extends Controller {
  /**
   * Analyze a Japanese sentence.
   * @param {string} sentence
   * @param {Object} overrides
   * @param {number} nBest
   * @returns {Promise<Object[]>}
   */
  static async analyzeSentence(sentence, overrides = {}, nBest = 1) {
    try {
      return await JapaneseNlp.analyzeSentence(sentence, overrides, nBest);
    } catch (err) {
      logger.error("error analyzing sentence: " + err.message);
      throw err;
    }
  }
}

module.exports = JapaneseController;
