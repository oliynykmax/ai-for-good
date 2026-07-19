import type { APIRoute } from "astro";
import { getSessionUser } from "../db/index";

export type SessionUser = {
  email: string;
  name: string;
  role: "founder" | "organizer";
};

// Over HTTPS we use the __Host- prefix, which the browser only accepts when the
// cookie is Secure, Path=/, and has no Domain — hardening against cookie fixation.
// Plain HTTP (local dev) can't use __Host-, so we fall back to a plain name.
export const SECURE_COOKIE = "__Host-session";
export const DEV_COOKIE = "session_token";

type Cookies = Parameters<APIRoute>[0]["cookies"];

export function readToken(cookies: Cookies): string | undefined {
  return cookies.get(SECURE_COOKIE)?.value ?? cookies.get(DEV_COOKIE)?.value;
}

/** Resolve the current user from the opaque session token cookie (server-side lookup). */
export function readSession(cookies: Cookies): SessionUser | null {
  const token = readToken(cookies);
  if (!token) return null;
  return getSessionUser(token);
}

/** Founders may only touch their own data; organizers may read any founder's. */
export function requireSessionForUser(session: SessionUser | null, userEmail?: string): string | null {
  if (!session) return "not authenticated";
  if (!userEmail) return "userEmail required";
  if (session.role !== "organizer" && session.email !== userEmail) return "forbidden";
  return null;
}

export function isHttps(request: Request): boolean {
  return new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
}

export function setSessionCookie(cookies: Cookies, request: Request, token: string, expiresAt: Date): void {
  const secure = isHttps(request);
  cookies.set(secure ? SECURE_COOKIE : DEV_COOKIE, token, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    expires: expiresAt,
    secure,
  });
}

export function clearSessionCookie(cookies: Cookies): void {
  // Clear both names so logout works regardless of how the session was set.
  cookies.delete(SECURE_COOKIE, { path: "/" });
  cookies.delete(DEV_COOKIE, { path: "/" });
}
