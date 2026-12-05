import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const originalFetch = globalThis.fetch;
const originalEnvironment = Object.fromEntries(
  ["RESEND_API_KEY", "SMTP_FROM", "FRONTEND_BASE_URL"].map((key) => [key, process.env[key]])
);
let sendEmailVerification;

before(async () => {
  process.env.RESEND_API_KEY = "test-resend-key";
  process.env.SMTP_FROM = "no-reply@example.com";
  process.env.FRONTEND_BASE_URL = "https://frontend.example";
  ({ sendEmailVerification } = await import("../src/services/emailService.js"));
});

after(() => {
  globalThis.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("Resend delivers verification emails through its HTTP API", async () => {
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, ...options };
    return new Response(null, { status: 200 });
  };

  await sendEmailVerification({
    email: "employee@example.com",
    name: "Example Employee",
    token: "verification-token",
  });

  const emailPayload = JSON.parse(request.body);
  assert.equal(request.url, "https://api.resend.com/emails");
  assert.equal(request.method, "POST");
  assert.equal(request.headers.Authorization, "Bearer test-resend-key");
  assert.equal(request.signal.aborted, false);
  assert.equal(emailPayload.from, "no-reply@example.com");
  assert.equal(emailPayload.to, "employee@example.com");
  assert.equal(emailPayload.subject, "Verify your Osan Lift account");
  assert.match(emailPayload.text, /https:\/\/frontend\.example\/verify-email\?token=verification-token/);
});

test("Resend HTTP failures are surfaced to the caller", async () => {
  globalThis.fetch = async () => new Response(null, { status: 503 });

  await assert.rejects(
    sendEmailVerification({
      email: "employee@example.com",
      name: "Example Employee",
      token: "verification-token",
    }),
    /HTTP 503/
  );
});
