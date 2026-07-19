import type { APIRoute } from "astro";
import { getUser, createSession, deleteSession } from "../../db/index";
import { readSession, setSessionCookie, clearSessionCookie, readToken } from "../../lib/server-auth";
import { googleConfigured } from "../../lib/google-auth";

export const POST: APIRoute = async ({ cookies, request }) => {
  const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  if (!body.email) return Response.json({ error: "email required" }, { status: 400 });
  if (!body.password) return Response.json({ error: "password required" }, { status: 400 });

  const email = body.email.trim().toLowerCase();
  const user = getUser(email);

  // Verify against the stored Argon2 hash. Run a dummy verify on unknown users so
  // response timing doesn't reveal whether an account exists.
  const hash = user?.password_hash ?? "$argon2id$v=19$m=65536,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  const ok = await Bun.password.verify(body.password, hash).catch(() => false);
  if (!user || !user.password_hash || !ok) {
    return Response.json({ error: "invalid credentials" }, { status: 401 });
  }

  const { token, expiresAt } = createSession(user.email);
  setSessionCookie(cookies, request, token, expiresAt);
  return Response.json({ user: { email: user.email, name: user.name, role: user.role } });
};

export const GET: APIRoute = async ({ cookies }) => {
  const user = readSession(cookies);
  return Response.json({ user, googleEnabled: googleConfigured() });
};

export const DELETE: APIRoute = async ({ cookies }) => {
  const token = readToken(cookies);
  if (token) deleteSession(token);
  clearSessionCookie(cookies);
  return Response.json({ ok: true });
};
