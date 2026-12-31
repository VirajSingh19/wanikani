// curtiz-japanese-nlp resolves data files relative to process.cwd(), so work
// from the project root before requiring any controllers/routes.
process.chdir(__dirname);

const express = require("express");
const cors = require("cors");
require("dotenv").config({ quiet: true });

const startup = require("./startup/");
const api = require("./api/app");
const logger = require("./lib/logger");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

const info = {
  name: "WaniKani Japanese NLP API",
};

app.get("/", (req, res) => {
  res.json(info);
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", api);

// error handling middleware
app.use(require("./lib/errorHandler"));

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || "127.0.0.1";

if (require.main === module) {
  app.listen(port, host, async () => {
    await startup();
    logger.info(`Server running at http://${host}:${port}`);
  });
}

// process did catch
process
  .on("unhandledRejection", (reason, p) => {
    logger.error("Unhandled Rejection for " + reason);
  })
  .on("uncaughtException", (err) => {
    logger.error("Uncaught Exception thrown " + err.message);
    process.exit(1);
  });

module.exports = app;
