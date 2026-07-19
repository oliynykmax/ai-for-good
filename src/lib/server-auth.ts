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

/** Founders may only touch their own data; organizers may read any founder's. */
export function requireSessionForUser(session: SessionUser | null, userEmail?: string): string | null {
  if (!session) return "not authenticated";
  if (!userEmail) return "userEmail required";
  if (session.role !== "organizer" && session.email !== userEmail) return "forbidden";
  return null;
}
