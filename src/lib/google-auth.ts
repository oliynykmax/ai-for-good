// Google OAuth (server-side confidential client). All token exchange happens
// server-to-server; the browser only ever receives our own session cookie.

export const GOOGLE_STATE_COOKIE = "g_oauth_state";
export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

/** Redirect URI Google calls back. Derived from request origin unless overridden. */
export function googleRedirectUri(request: Request): string {
  if (process.env.GOOGLE_REDIRECT_URI) return process.env.GOOGLE_REDIRECT_URI;
  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  return `${proto}://${host}/api/auth/google/callback`;
}

export function isInviteValid(code: string | undefined): boolean {
  const required = process.env.SIGNUP_INVITE_CODE?.trim().toUpperCase();
  if (!required) return false;
  return (code ?? "").trim().toUpperCase() === required;
}

export type GoogleState = { nonce: string; invite: string };

export async function exchangeCode(code: string, redirectUri: string): Promise<{ email: string; name: string; verified: boolean } | null> {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID!,
    client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });
  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!tokenRes.ok) return null;
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) return null;

  const infoRes = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!infoRes.ok) return null;
  const info = (await infoRes.json()) as { email?: string; name?: string; email_verified?: boolean };
  if (!info.email) return null;
  return {
    email: info.email.trim().toLowerCase(),
    name: info.name?.trim() || info.email.split("@")[0]!,
    verified: info.email_verified !== false,
  };
}
