#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const backendDir = path.resolve(__dirname, "..");
require("dotenv").config({ path: path.join(backendDir, ".env"), quiet: true });

function resolveCollectionDir() {
  const collectionDir = process.env.BRUNO_COLLECTION_PATH;
  if (!collectionDir) {
    throw new Error(
      "BRUNO_COLLECTION_PATH is not set. Add it to apps/backend/.env"
    );
  }

  const resolvedCollectionDir = path.resolve(collectionDir);
  if (
    !fs.existsSync(resolvedCollectionDir) ||
    !fs.statSync(resolvedCollectionDir).isDirectory() ||
    !fs.existsSync(path.join(resolvedCollectionDir, "opencollection.yml"))
  ) {
    throw new Error(
      `"${resolvedCollectionDir}" is not a Bruno collection (missing opencollection.yml).`
    );
  }

  return resolvedCollectionDir;
}

function getBaseUrl() {
  const host = process.env.HOST || "127.0.0.1";
  const port = process.env.PORT || "3000";
  return `http://${host}:${port}`;
}

// Per-endpoint metadata used to produce friendlier Bruno requests. Any route
// that is registered in the app but missing here still gets a generated request.
const ENDPOINT_METADATA = {
  "GET /": {
    file: "root.yml",
    name: "API info",
  },
  "GET /health": {
    file: "health.yml",
    name: "Health check",
  },
  "GET /api/v1/sentence/:sentence": {
    file: "sentence-get.yml",
    name: "Analyze sentence (GET)",
    params: [
      {
        name: "sentence",
        value: "それは昨日のことちゃった",
        type: "path",
      },
    ],
  },
  "POST /api/v1/sentence": {
    file: "sentence-post.yml",
    name: "Analyze sentence (POST)",
    headers: [{ name: "Content-Type", value: "application/json" }],
    body: {
      type: "json",
      data: JSON.stringify(
        {
          sentence: "それは昨日のことちゃった",
          overrides: {},
          nBest: 1,
        },
        null,
        2
      ),
    },
  },
  "GET /api/v1/kanji": {
    file: "kanji-list.yml",
    name: "List JLPT kanji",
    params: [
      {
        name: "jlpt",
        value: "N5",
        type: "query",
        disabled: true,
        description: "Optional filter: N1, N2, N3, N4 or N5",
      },
    ],
  },
  "GET /api/v1/kanji/jlpt/:level": {
    file: "kanji-jlpt.yml",
    name: "List JLPT kanji by level",
    params: [{ name: "level", value: "N5", type: "path" }],
  },
  "GET /api/v1/kanji/radicals": {
    file: "kanji-radicals-list.yml",
    name: "List Kangxi radicals",
    params: [
      {
        name: "include",
        value: "full",
        type: "query",
        disabled: true,
        description:
          "Comma-separated extra fields: full (or reading, strokes, variants, examples, description, stats, url)",
      },
      {
        name: "q",
        value: "water",
        type: "query",
        disabled: true,
        description: "Case-insensitive search across character, meaning, reading, description and variants",
      },
      {
        name: "strokes",
        value: "4",
        type: "query",
        disabled: true,
        description: "Exact stroke count filter",
      },
      {
        name: "minStrokes",
        value: "1",
        type: "query",
        disabled: true,
        description: "Minimum stroke count filter",
      },
      {
        name: "maxStrokes",
        value: "6",
        type: "query",
        disabled: true,
        description: "Maximum stroke count filter",
      },
      {
        name: "limit",
        value: "10",
        type: "query",
        disabled: true,
        description: "Maximum number of radicals to return",
      },
      {
        name: "offset",
        value: "0",
        type: "query",
        disabled: true,
        description: "Number of matching radicals to skip",
      },
    ],
  },
  "GET /api/v1/kanji/:kanji/radicals": {
    file: "kanji-radicals.yml",
    name: "Kanji radicals",
    params: [
      { name: "kanji", value: "語", type: "path" },
      {
        name: "depth",
        value: "1",
        type: "query",
        disabled: true,
        description: "Maximum decomposition depth (positive integer)",
      },
      {
        name: "include",
        value: "kanji,kangxi,explanation,examples",
        type: "query",
        disabled: true,
        description:
          "Comma-separated optional sections: kanji, kangxi, explanation, examples",
      },
      {
        name: "flat",
        value: "true",
        type: "query",
        disabled: true,
        description: "Return a flat components array instead of decomposition",
      },
    ],
  },
};

const ORDER = [
  "GET /health",
  "GET /",
  "GET /api/v1/sentence/:sentence",
  "POST /api/v1/sentence",
  "GET /api/v1/kanji",
  "GET /api/v1/kanji/jlpt/:level",
  "GET /api/v1/kanji/radicals",
  "GET /api/v1/kanji/:kanji/radicals",
];

function collectFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else if (entry.name.endsWith(".js")) {
      files.push(fullPath);
    }
  }
  return files;
}

function discoverRoutes() {
  const routes = new Map();
  const methodMap = { get: "GET", post: "POST", put: "PUT" };

  // Routes registered with RouteUtil under /api
  const routeDir = path.join(backendDir, "api", "routes");
  const routeRegex =
    /new\s+RouteUtil\s*\(\s*RouteUtil\.methods\.(get|post|put)\s*,\s*["'`]([^"'`]+)["'`]\s*\)/g;
  for (const file of collectFiles(routeDir)) {
    const source = fs.readFileSync(file, "utf8");
    for (const match of source.matchAll(routeRegex)) {
      const method = methodMap[match[1]];
      const endpoint = `/api${match[2]}`;
      routes.set(`${method} ${endpoint}`, { method, path: endpoint });
    }
  }

  // Top-level app routes such as / and /health
  const appSource = fs.readFileSync(path.join(backendDir, "app.js"), "utf8");
  const appRegex = /app\.(get|post|put)\s*\(\s*["'`]([^"'`]+)["'`]/g;
  for (const match of appSource.matchAll(appRegex)) {
    const method = methodMap[match[1]];
    const endpoint = match[2];
    routes.set(`${method} ${endpoint}`, { method, path: endpoint });
  }

  return [...routes.entries()].map(([key, route]) => ({ key, ...route }));
}

function makeFallbackFile(route) {
  const slug = route.path
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${route.method.toLowerCase()}-${slug || "root"}.yml`;
}

function pathParams(endpoint) {
  return [...endpoint.matchAll(/:([A-Za-z0-9_]+)/g)].map((match) => ({
    name: match[1],
    value: "",
    type: "path",
  }));
}

function yamlString(value) {
  return JSON.stringify(String(value));
}

function renderRequest(route, meta, seq, baseUrl) {
  const endpoint = meta.url || route.path;
  const params = meta.params || pathParams(endpoint);
  const url = `${baseUrl}${endpoint}`;

  const lines = [
    "info:",
    `  name: ${yamlString(meta.name || `${route.method} ${endpoint}`)}`,
    "  type: http",
    `  seq: ${seq}`,
    "",
    "http:",
    `  method: ${route.method}`,
    `  url: ${yamlString(url)}`,
  ];

  if (params.length) {
    lines.push("  params:");
    for (const param of params) {
      lines.push(`    - name: ${yamlString(param.name)}`);
      lines.push(`      value: ${yamlString(param.value ?? "")}`);
      lines.push(`      type: ${param.type}`);
      if (param.description) {
        lines.push(`      description: ${yamlString(param.description)}`);
      }
      if (param.disabled) {
        lines.push("      disabled: true");
      }
    }
  }

  if (meta.headers?.length) {
    lines.push("  headers:");
    for (const header of meta.headers) {
      lines.push(`    - name: ${yamlString(header.name)}`);
      lines.push(`      value: ${yamlString(header.value)}`);
    }
  }

  if (meta.body) {
    lines.push("  body:");
    lines.push(`    type: ${meta.body.type}`);
    lines.push("    data: |-");
    for (const line of String(meta.body.data).split("\n")) {
      lines.push(`      ${line}`);
    }
  }

  lines.push(
    "  auth: inherit",
    "",
    "settings:",
    "  encodeUrl: true",
    "  timeout: 0",
    "  followRedirects: true",
    "  maxRedirects: 5",
    "  forwardAuthorizationHeader: false"
  );

  return `${lines.join("\n")}\n`;
}

function syncBruno({ log = console.log } = {}) {
  const resolvedCollectionDir = resolveCollectionDir();
  const baseUrl = getBaseUrl();
  const discovered = discoverRoutes();
  const orderIndex = new Map(ORDER.map((key, index) => [key, index]));
  discovered.sort((a, b) => {
    const ai = orderIndex.has(a.key) ? orderIndex.get(a.key) : Infinity;
    const bi = orderIndex.has(b.key) ? orderIndex.get(b.key) : Infinity;
    if (ai !== bi) return ai - bi;
    return a.key.localeCompare(b.key);
  });

  const requests = discovered.map((route, index) => {
    const meta = ENDPOINT_METADATA[route.key] || {};
    return {
      ...route,
      meta,
      file: meta.file || makeFallbackFile(route),
      seq: index + 1,
    };
  });

  const desiredFiles = new Set(requests.map((request) => request.file));
  if (desiredFiles.size !== requests.length) {
    const seen = new Set();
    for (const request of requests) {
      if (seen.has(request.file)) {
        throw new Error(
          `Duplicate Bruno filename generated: ${request.file}`
        );
      }
      seen.add(request.file);
    }
  }

  // Remove stale request files at the collection root, keep opencollection.yml
  // and any folders/environment files.
  for (const entry of fs.readdirSync(resolvedCollectionDir, {
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !entry.name.endsWith(".yml")) continue;
    if (entry.name === "opencollection.yml") continue;
    if (!desiredFiles.has(entry.name)) {
      fs.unlinkSync(path.join(resolvedCollectionDir, entry.name));
      log(`Removed stale request: ${entry.name}`);
    }
  }

  for (const request of requests) {
    const contents = renderRequest(
      request,
      request.meta,
      request.seq,
      baseUrl
    );
    fs.writeFileSync(
      path.join(resolvedCollectionDir, request.file),
      contents,
      "utf8"
    );
    log(
      `Synced ${request.file} -> ${request.method} ${request.meta.url || request.path}`
    );
  }

  log(`Synced ${requests.length} API requests into ${resolvedCollectionDir}`);

  return {
    count: requests.length,
    collectionDir: resolvedCollectionDir,
  };
}

if (require.main === module) {
  try {
    syncBruno();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

module.exports = { syncBruno };
