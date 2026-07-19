import type { APIRoute } from "astro";
import { getUser, createUser, createSession } from "../../db/index";
import { setSessionCookie } from "../../lib/server-auth";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const POST: APIRoute = async ({ cookies, request }) => {
  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
    name?: string;
    inviteCode?: string;
  };

  // Cohort gate: an invite code is always required. Fail closed if the server
  // has no code configured, so signup can never be left unintentionally open.
  const requiredCode = process.env.SIGNUP_INVITE_CODE;
  if (!requiredCode) {
    return Response.json({ error: "signup is not currently open" }, { status: 403 });
  }
  const inviteCode = (body.inviteCode ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(inviteCode)) {
    return Response.json({ error: "invite code must be 6 letters or digits" }, { status: 400 });
  }
  if (inviteCode !== requiredCode.trim().toUpperCase()) {
    return Response.json({ error: "invalid invite code" }, { status: 403 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const name = (body.name ?? "").trim();
  const password = body.password ?? "";

  if (!EMAIL_RE.test(email)) return Response.json({ error: "valid email required" }, { status: 400 });
  if (!name) return Response.json({ error: "name required" }, { status: 400 });
  if (password.length < 8) return Response.json({ error: "password must be at least 8 characters" }, { status: 400 });

  if (getUser(email)) return Response.json({ error: "account already exists" }, { status: 409 });

  const passwordHash = await Bun.password.hash(password); // argon2id by default
  createUser(email, name, "founder", passwordHash);

  const { token, expiresAt } = createSession(email);
  setSessionCookie(cookies, request, token, expiresAt);
  return Response.json({ user: { email, name, role: "founder" } });
};
