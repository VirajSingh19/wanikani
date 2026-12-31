const Response = require("./response");

// StatusCodes according to https://developer.mozilla.org/en-US/docs/Web/HTTP/Status
const statusCodes = {
  Continue: 100,
  OK: 200,
  Created: 201,
  Accepted: 202,
  NoContent: 204,
  "Bad Request": 400,
  Unauthorized: 401,
  Forbidden: 403,
  "Not Found": 404,
  "Method Not Allowed": 405,
  "Request Timeout": 408,
  "Payload Too Large": 413,
  "Unprocessable Entity": 422,
  "Internal Server Error": 500,
  "Not Implemented": 501,
  "Bad Gateway": 502,
  "Service Unavailable": 503,
};

class ApiErrors extends Response {
  static getStatusCodes() {
    return statusCodes;
  }

  static sampleError(message, detail, status, path = "") {
    return {
      message,
      detail,
      status,
      path,
    };
  }

  static invalidPassword() {
    return this.sampleError(
      "Password is not correct",
      "Incorrect Password",
      statusCodes.Unauthorized
    );
  }

  static invalidAuth() {
    return this.sampleError(
      "Auth token not correct",
      "Auth token Incorrect",
      statusCodes.Forbidden
    );
  }
}

module.exports = ApiErrors;
