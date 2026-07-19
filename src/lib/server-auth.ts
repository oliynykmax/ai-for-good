import { auth } from "./auth";

export type SessionUser = {
  email: string;
  name: string;
  role: "founder" | "organizer";
};

/** Resolve the current user from the Better Auth session (server-side). */
export async function readSession(request: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.email) return null;
  const role = (session.user as { role?: string }).role === "organizer" ? "organizer" : "founder";
  return {
    email: session.user.email,
    name: session.user.name || session.user.email.split("@")[0]!,
    role,
  };
}

export type AuthCheck =
  | { ok: true }
  | { ok: false; status: number; error: string };

/**
 * Founders may only touch their own data; organizers may read any founder's.
 * Returns a typed result so every caller maps the failure to the same status
 * code (previously chat.ts collapsed everything to 403 while persistence.ts
 * distinguished 401 vs 403).
 */
export function requireSessionForUser(session: SessionUser | null, userEmail?: string): AuthCheck {
  if (!session) return { ok: false, status: 401, error: "not authenticated" };
  if (!userEmail) return { ok: false, status: 400, error: "userEmail required" };
  if (session.role !== "organizer" && session.email !== userEmail) {
    return { ok: false, status: 403, error: "forbidden" };
  }
  return { ok: true };
}

/** Convenience: turn a failed AuthCheck straight into a JSON Response. */
export function authErrorResponse(check: Extract<AuthCheck, { ok: false }>): Response {
  return Response.json({ error: check.error }, { status: check.status });
}
