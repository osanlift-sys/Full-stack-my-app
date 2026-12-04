import { defineConfig, env } from "prisma/config";
import { loadEnvironmentFiles } from "./src/config/load-env.js";

loadEnvironmentFiles();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env("DATABASE_URL") },
});
