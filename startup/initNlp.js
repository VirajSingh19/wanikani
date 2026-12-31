const logger = require("../lib/logger");
const JapaneseNlp = require("../lib/japanese");

async function initNlp() {
  await JapaneseNlp.ready;
  logger.info("Japanese NLP data initialized");
}

module.exports = initNlp;
