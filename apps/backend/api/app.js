const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express.Router();
const route = path.join(__dirname, "routes");

function importAndUse(routePath) {
  app.use("/", require(routePath));
}

function importAll(dir) {
  const contents = fs.readdirSync(dir);
  for (const content of contents) {
    const fullPath = path.join(dir, content);
    if (content.endsWith(".js")) {
      importAndUse(fullPath);
    } else if (fs.statSync(fullPath).isDirectory()) {
      importAll(fullPath);
    }
  }
}

// imports all .js files inside route directory
importAll(route);

module.exports = app;
