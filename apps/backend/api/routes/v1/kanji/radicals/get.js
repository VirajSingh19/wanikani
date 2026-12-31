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

route.validateParams(paramsSchema);

module.exports = route.middleware(async function (req, res, next) {
  try {
    const result = await KanjiController.getRadicals(req.params.kanji);
    res.json(route.response(result));
  } catch (err) {
    next(err);
  }
});
