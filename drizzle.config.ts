import { defineConfig } from "drizzle-kit";
import { databaseEnv } from "./src/db/env";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: databaseEnv(),
});
