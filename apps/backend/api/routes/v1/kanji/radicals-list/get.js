const KanjiController = require("../../../../../controllers/KanjiController");
const RouteUtil = require("../../../../../lib/routeUtil");

const route = new RouteUtil(RouteUtil.methods.get, "/v1/kanji/radicals");

const querySchema = {
  type: "object",
  properties: {
    include: {
      type: "string",
      pattern:
        "^(full|all|reading|strokes|variants|examples|description|stats|url)(,(full|all|reading|strokes|variants|examples|description|stats|url))*$",
    },
    q: { type: "string", minLength: 1, maxLength: 100 },
    strokes: { type: "string", pattern: "^[1-9][0-9]*$" },
    minStrokes: { type: "string", pattern: "^[1-9][0-9]*$" },
    maxStrokes: { type: "string", pattern: "^[1-9][0-9]*$" },
    limit: { type: "string", pattern: "^[1-9][0-9]*$" },
    offset: { type: "string", pattern: "^(0|[1-9][0-9]*)$" },
  },
  additionalProperties: false,
};

route.validateQuery(querySchema);

module.exports = route.middleware(async function (req, res, next) {
  try {
    const options = {};
    if (req.query.include !== undefined) {
      options.include = req.query.include.split(",");
    }
    if (req.query.q !== undefined) options.q = req.query.q;
    for (const key of [
      "strokes",
      "minStrokes",
      "maxStrokes",
      "limit",
      "offset",
    ]) {
      if (req.query[key] !== undefined) options[key] = Number(req.query[key]);
    }

    const { result, meta } = KanjiController.listRadicals(options);
    res.set("X-Total-Count", String(meta.total));
    res.set("X-Returned-Count", String(meta.returned));
    if (meta.limit != null) res.set("X-Limit", String(meta.limit));
    if (meta.offset) res.set("X-Offset", String(meta.offset));
    res.json(route.response(result));
  } catch (err) {
    next(err);
  }
});
