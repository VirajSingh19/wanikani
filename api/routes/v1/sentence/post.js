const JapaneseController = require("../../../../controllers/JapaneseController");
const RouteUtil = require("../../../../lib/routeUtil");

const route = new RouteUtil(RouteUtil.methods.post, "/v1/sentence");

const bodySchema = {
  type: "object",
  required: ["sentence"],
  properties: {
    sentence: { type: "string", minLength: 1, pattern: "\\S" },
    overrides: { type: "object" },
    nBest: { type: "integer", minimum: 1 },
  },
  additionalProperties: false,
};

route.validateBody(bodySchema);

module.exports = route.middleware(async function (req, res, next) {
  try {
    const { sentence, overrides = {}, nBest = 1 } = req.body;
    const result = await JapaneseController.analyzeSentence(sentence, overrides, nBest);
    res.json(route.response(result));
  } catch (err) {
    next(err);
  }
});
