const KanjiController = require("../../../../../controllers/KanjiController");
const RouteUtil = require("../../../../../lib/routeUtil");

const route = new RouteUtil(RouteUtil.methods.get, "/v1/kanji/radicals");

module.exports = route.middleware(async function (req, res, next) {
  try {
    const result = KanjiController.listRadicals();
    res.json(route.response(result));
  } catch (err) {
    next(err);
  }
});
