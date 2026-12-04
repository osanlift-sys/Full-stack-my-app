import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const projectRoot = path.resolve(backendRoot, "..");

export function loadEnvironmentFiles() {
  const envFiles = [
    path.join(projectRoot, ".env.local"),
    path.join(projectRoot, ".env"),
    path.join(backendRoot, ".env.local"),
    path.join(backendRoot, ".env"),
  ];

  for (const envFile of envFiles) {
    if (existsSync(envFile)) {
      dotenv.config({ path: envFile, override: false });
    }
  }
}
