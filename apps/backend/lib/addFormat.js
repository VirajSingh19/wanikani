const _ = require("lodash");

module.exports = [
  {
    name: "numstr",
    validatingFunction: (data) => {
      return _.isString(data) && Number.isInteger(+data);
    },
  },
];
