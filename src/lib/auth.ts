import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { getDb, ensureUser } from "../db/index";

function inviteRequired(): string | null {
  return process.env.SIGNUP_INVITE_CODE?.trim().toUpperCase() || null;
}

function inviteOk(code: string | undefined | null): boolean {
  const required = inviteRequired();
  if (!required) return false; // fail closed: no code configured => no signups
  return (code ?? "").trim().toUpperCase() === required;
}

/** Pull our short-lived, non-secret invite cookie out of a request's Cookie header. */
function inviteFromCookie(headers: Headers | undefined): string | undefined {
  const raw = headers?.get("cookie");
  if (!raw) return undefined;
  const match = raw.match(/(?:^|;\s*)sb_invite=([^;]+)/);
  return match ? decodeURIComponent(match[1]!) : undefined;
}

const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  database: getDb(),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || undefined,
  trustedOrigins: process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",").map((s) => s.trim()) || undefined,

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Email verification wired but off until a mail provider is configured.
    requireEmailVerification: false,
  },

  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : undefined,

  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "founder", input: false },
    },
  },

  // Invite gating for email/password signup (Google is gated in create.before).
  hooks: {},

  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          // Fires only when a brand-new user is created (email signup or first
          // Google login). Existing users log in without ever reaching here.
          // Invite arrives either in the signup body or the sb_invite cookie
          // (set client-side before an OAuth redirect).
          const fromBody = (context?.body as { inviteCode?: string } | undefined)?.inviteCode;
          const invite = fromBody ?? inviteFromCookie(context?.headers);
          if (!inviteOk(invite)) {
            throw new APIError("FORBIDDEN", { message: "A valid invite code is required to create an account." });
          }
          return { data: user };
        },
        after: async (user) => {
          // Mirror into the app users table so persistence FKs (keyed by email) work.
          const role = (user as { role?: string }).role === "organizer" ? "organizer" : "founder";
          try {
            ensureUser(user.email, user.name || user.email.split("@")[0]!, role);
          } catch {
            // non-fatal
          }
        },
      },
    },
  },
});
