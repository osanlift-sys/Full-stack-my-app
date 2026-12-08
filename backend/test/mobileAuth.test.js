import assert from "node:assert/strict";
import { test } from "node:test";
import { csrfProtection } from "../src/middleware/csrfProtection.js";

function runCsrf({ authorization, cookie, origin, body, headers = {} }) {
  const requestHeaders = { ...headers, ...(cookie ? { cookie } : {}) };
  const req = {
    method: "POST",
    headers: requestHeaders,
    body,
    get(name) {
      if (name.toLowerCase() === "authorization") return authorization;
      if (name.toLowerCase() === "origin") return origin;
      if (name.toLowerCase() === "x-csrf-token") return undefined;
      if (name.toLowerCase() === "x-client-type") return requestHeaders["x-client-type"];
      return undefined;
    },
  };
  let error;
  csrfProtection(req, {}, (nextError) => {
    error = nextError;
  });
  return error;
}

test("Bearer mutations do not require browser CSRF cookies", () => {
  assert.equal(runCsrf({ authorization: "Bearer mobile-access-token" }), undefined);
});

test("native refresh and logout token bodies bypass cookie CSRF when Origin is absent", () => {
  assert.equal(runCsrf({
    cookie: "refreshToken=opaque-refresh-token",
    body: { refreshToken: "opaque-refresh-token" },
  }), undefined);
});

test("originless mobile login works when the device retains backend cookies", () => {
  assert.equal(runCsrf({
    cookie: "csrfToken=stale-browser-cookie",
    headers: { "x-client-type": "mobile" },
  }), undefined);
});

test("cookie-backed requests without a native token still require CSRF validation", () => {
  const error = runCsrf({ cookie: "accessToken=browser-session" });
  assert.equal(error.status, 403);
  assert.equal(error.code, "CSRF_VALIDATION_FAILED");
});
