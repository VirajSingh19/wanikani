const logger = require("../lib/logger");
const { syncBruno } = require("../scripts/syncBruno");

async function initBrunoCollection() {
  try {
    const { count, collectionDir } = syncBruno({
      log: (message) => logger.info(message),
    });
    logger.info(
      `Bruno collection synced (${count} requests) at ${collectionDir}`
    );
  } catch (err) {
    logger.warn(`Bruno collection sync skipped: ${err.message}`);
  }
}

module.exports = initBrunoCollection;
