#!/usr/bin/env bun
/**
 * Provision a user account (typically an organizer, who cannot self-register).
 *
 * Usage:
 *   DB_PATH=/opt/sprint-buddy-data/sprint-buddy.db \
 *     bun scripts/create-user.ts <email> <name> <founder|organizer> <password>
 *
 * If <password> is omitted, a strong one is generated and printed once.
 */
import { getUser, createUser } from "../src/db/index";

const [email, name, role, passwordArg] = process.argv.slice(2);

if (!email || !name || (role !== "founder" && role !== "organizer")) {
  console.error("Usage: bun scripts/create-user.ts <email> <name> <founder|organizer> [password]");
  process.exit(1);
}

const normalizedEmail = email.trim().toLowerCase();
if (getUser(normalizedEmail)) {
  console.error(`User ${normalizedEmail} already exists.`);
  process.exit(1);
}

const password = passwordArg || crypto.randomUUID().replace(/-/g, "").slice(0, 16);
const passwordHash = await Bun.password.hash(password);
createUser(normalizedEmail, name.trim(), role, passwordHash);

console.log(`Created ${role}: ${normalizedEmail}`);
if (!passwordArg) console.log(`Generated password (shown once): ${password}`);
