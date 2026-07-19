#!/usr/bin/env bun
/**
 * Run Better Auth's schema migrations under the Bun runtime.
 *
 * The `@better-auth/cli migrate` command runs under Node (via jiti) and cannot
 * load `bun:sqlite`, so we invoke the migration programmatically here instead.
 *
 *   DB_PATH=./data/sprint-buddy.db bun scripts/auth-migrate.ts
 */
import { getMigrations } from "better-auth/db/migration";
import { auth } from "../src/lib/auth";

const { runMigrations, toBeAdded, toBeCreated } = await getMigrations(auth.options);

if (toBeCreated.length === 0 && toBeAdded.length === 0) {
  console.log("Better Auth schema already up to date.");
} else {
  await runMigrations();
  console.log(
    `Better Auth migration applied: created [${toBeCreated.map((t) => t.table).join(", ")}], ` +
    `altered [${toBeAdded.map((t) => t.table).join(", ")}].`,
  );
}
