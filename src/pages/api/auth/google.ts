import type { APIRoute } from "astro";
import { googleConfigured, googleRedirectUri, GOOGLE_AUTH_URL, GOOGLE_STATE_COOKIE } from "../../../lib/google-auth";
import { isHttps } from "../../../lib/server-auth";

export const GET: APIRoute = async ({ request, cookies, redirect, url }) => {
  if (!googleConfigured()) return redirect("/?authError=google_unavailable");

  const nonce = crypto.randomUUID();
  // Carry the invite code the user typed (for new-account gating) inside the
  // state cookie — never in the URL. CSRF is enforced by matching the nonce.
  const invite = (url.searchParams.get("invite") ?? "").trim().toUpperCase().slice(0, 6);

  cookies.set(GOOGLE_STATE_COOKIE, JSON.stringify({ nonce, invite }), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps(request),
    maxAge: 600,
  });

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(request),
    response_type: "code",
    scope: "openid email profile",
    state: nonce,
    prompt: "select_account",
  });
  return redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
};
