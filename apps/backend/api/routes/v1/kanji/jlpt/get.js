const KanjiController = require("../../../../../controllers/KanjiController");
const RouteUtil = require("../../../../../lib/routeUtil");

const route = new RouteUtil(RouteUtil.methods.get, "/v1/kanji/jlpt/:level");

const paramsSchema = {
  type: "object",
  required: ["level"],
  properties: {
    level: { type: "string", pattern: "^[Nn][1-5]$" },
  },
  additionalProperties: false,
};

route.validateParams(paramsSchema);

module.exports = route.middleware(async function (req, res, next) {
  try {
    const result = KanjiController.listKanji(req.params.level);
    res.json(route.response(result));
  } catch (err) {
    next(err);
  }
});
