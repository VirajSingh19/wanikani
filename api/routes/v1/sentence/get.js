const JapaneseController = require("../../../../controllers/JapaneseController");
const RouteUtil = require("../../../../lib/routeUtil");

const route = new RouteUtil(RouteUtil.methods.get, "/v1/sentence/:sentence");

const paramsSchema = {
  type: "object",
  required: ["sentence"],
  properties: {
    sentence: { type: "string", minLength: 1, pattern: "\\S" },
  },
  additionalProperties: false,
};

route.validateParams(paramsSchema);

module.exports = route.middleware(async function (req, res, next) {
  try {
    const result = await JapaneseController.analyzeSentence(req.params.sentence);
    res.json(route.response(result));
  } catch (err) {
    next(err);
  }
});
