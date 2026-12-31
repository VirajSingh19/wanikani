const KanjiController = require("../../../../controllers/KanjiController");
const RouteUtil = require("../../../../lib/routeUtil");

const route = new RouteUtil(RouteUtil.methods.get, "/v1/kanji");

const querySchema = {
  type: "object",
  properties: {
    jlpt: { type: "string", pattern: "^[Nn][1-5]$" },
  },
  additionalProperties: false,
};

route.validateQuery(querySchema);

module.exports = route.middleware(async function (req, res, next) {
  try {
    const result = KanjiController.listKanji(req.query.jlpt);
    res.json(route.response(result));
  } catch (err) {
    next(err);
  }
});
