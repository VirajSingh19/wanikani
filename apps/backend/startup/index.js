const initNlp = require("./initNlp");

async function startup() {
  await initNlp();
}

module.exports = startup;
