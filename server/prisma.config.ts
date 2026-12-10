import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { defineConfig, env } from "prisma/config";

const serverEnv = path.resolve(process.cwd(), ".env");
const rootEnv = path.resolve(process.cwd(), "../.env");
const rootEnvLocal = path.resolve(process.cwd(), "../.env.local");

if (fs.existsSync(serverEnv)) dotenv.config({ path: serverEnv });
if (fs.existsSync(rootEnv)) dotenv.config({ path: rootEnv, override: true });
if (fs.existsSync(rootEnvLocal)) dotenv.config({ path: rootEnvLocal, override: true });

if (process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
  process.env.DATABASE_URL_UNPOOLED = process.env.DATABASE_URL;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    url: env("DATABASE_URL"),
    directUrl: env("DATABASE_URL_UNPOOLED"),
  },
});
