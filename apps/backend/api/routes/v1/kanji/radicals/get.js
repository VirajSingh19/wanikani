const KanjiController = require("../../../../../controllers/KanjiController");
const RouteUtil = require("../../../../../lib/routeUtil");

const route = new RouteUtil(RouteUtil.methods.get, "/v1/kanji/:kanji/radicals");

const paramsSchema = {
  type: "object",
  required: ["kanji"],
  properties: {
    kanji: { type: "string", minLength: 1, maxLength: 1 },
  },
  additionalProperties: false,
};

const querySchema = {
  type: "object",
  properties: {
    depth: { type: "string", pattern: "^[1-9][0-9]*$" },
    include: {
      type: "string",
      pattern:
        "^(kanji|kangxi|explanation|examples)(,(kanji|kangxi|explanation|examples))*$",
    },
    flat: { type: "string", enum: ["true", "false", "1", "0"] },
  },
  additionalProperties: false,
};

route.validateParams(paramsSchema);
route.validateQuery(querySchema);

module.exports = route.middleware(async function (req, res, next) {
  try {
    const options = {};
    if (req.query.depth !== undefined) {
      options.depth = Number(req.query.depth);
    }
    if (req.query.include !== undefined) {
      options.include = req.query.include.split(",");
    }
    if (req.query.flat !== undefined) {
      options.flat = req.query.flat === "true" || req.query.flat === "1";
    }

    const result = await KanjiController.getRadicals(
      req.params.kanji,
      options
    );
    res.json(route.response(result));
  } catch (err) {
    next(err);
  }
});
