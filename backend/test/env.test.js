import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("trims whitespace around FRONTEND_BASE_URL before URL validation", () => {
  const result = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      "const { env } = await import('./src/config/env.js'); if (env.FRONTEND_BASE_URL !== 'https://frontend.example/') process.exit(2);",
    ],
    {
      cwd: backendRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        FRONTEND_BASE_URL: "  https://frontend.example/  ",
      },
    }
  );

  assert.equal(result.status, 0, result.stderr);
});

test("AUTO_VERIFY_EMAIL allows startup without an email provider", () => {
  const result = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      "const { assertRuntimeConfig, env } = await import('./src/config/env.js'); assertRuntimeConfig(); if (!env.AUTO_VERIFY_EMAIL) process.exit(2);",
    ],
    {
      cwd: backendRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        NODE_ENV: "test",
        DATABASE_URL: "postgresql://test:test@localhost:5432/test",
        JWT_ACCESS_SECRET: "test-only-jwt-secret-with-at-least-32-characters",
        FRONTEND_BASE_URL: "https://frontend.example",
        GOOGLE_CLIENT_ID: "test-client-id",
        SMTP_HOST: "",
        SMTP_PORT: "",
        SMTP_USER: "",
        SMTP_PASSWORD: "",
        SMTP_FROM: "",
        RESEND_API_KEY: "",
        AUTO_VERIFY_EMAIL: "true",
      },
    }
  );

  assert.equal(result.status, 0, result.stderr);
});
