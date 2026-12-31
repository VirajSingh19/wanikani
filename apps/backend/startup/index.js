const initNlp = require("./initNlp");
const initBrunoCollection = require("./initBrunoCollection");

async function startup() {
  await initBrunoCollection();
  await initNlp();
}

module.exports = startup;
