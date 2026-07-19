#!/usr/bin/env bun
/**
 * Provision a user account (typically an organizer, who cannot self-register).
 * Creates the account through Better Auth (proper password hashing) and then
 * sets the role.
 *
 * Usage:
 *   DB_PATH=/opt/sprint-buddy-data/sprint-buddy.db SIGNUP_INVITE_CODE=ABC123 \
 *     bun scripts/create-user.ts <email> <name> <founder|organizer> [password]
 *
 * SIGNUP_INVITE_CODE must be set (the signup hook requires it). If <password>
 * is omitted, a strong one is generated and printed once.
 */
import { auth } from "../src/lib/auth";
import { getDb } from "../src/db/index";

const [emailArg, nameArg, role, passwordArg] = process.argv.slice(2);

if (!emailArg || !nameArg || (role !== "founder" && role !== "organizer")) {
  console.error("Usage: bun scripts/create-user.ts <email> <name> <founder|organizer> [password]");
  process.exit(1);
}
if (!process.env.SIGNUP_INVITE_CODE) {
  console.error("SIGNUP_INVITE_CODE must be set so the signup hook accepts this account.");
  process.exit(1);
}

const email = emailArg.trim().toLowerCase();
const name = nameArg.trim();
const password = passwordArg || crypto.randomUUID().replace(/-/g, "").slice(0, 16);

const res = await auth.api.signUpEmail({
  body: { email, password, name, inviteCode: process.env.SIGNUP_INVITE_CODE },
}).catch((e: unknown) => {
  console.error("Failed to create user:", (e as Error).message);
  process.exit(1);
});

if (!res?.user) {
  console.error("Failed to create user.");
  process.exit(1);
}

// Set the role in both Better Auth's user table and the app mirror.
const db = getDb();
db.run("UPDATE user SET role = ? WHERE email = ?", [role, email]);
db.run("UPDATE users SET role = ? WHERE email = ?", [role, email]);

console.log(`Created ${role}: ${email}`);
if (!passwordArg) console.log(`Generated password (shown once): ${password}`);
