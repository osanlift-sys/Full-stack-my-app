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
