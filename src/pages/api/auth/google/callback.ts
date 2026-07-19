import type { APIRoute } from "astro";
import { getUser, createOAuthUser, createSession } from "../../../../db/index";
import { setSessionCookie } from "../../../../lib/server-auth";
import {
  googleConfigured,
  googleRedirectUri,
  exchangeCode,
  isInviteValid,
  GOOGLE_STATE_COOKIE,
  type GoogleState,
} from "../../../../lib/google-auth";

export const GET: APIRoute = async ({ request, cookies, redirect, url }) => {
  if (!googleConfigured()) return redirect("/?authError=google_unavailable");

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const raw = cookies.get(GOOGLE_STATE_COOKIE)?.value;
  cookies.delete(GOOGLE_STATE_COOKIE, { path: "/" });

  if (!code || !state || !raw) return redirect("/?authError=google_failed");

  let saved: GoogleState;
  try {
    saved = JSON.parse(raw) as GoogleState;
  } catch {
    return redirect("/?authError=google_failed");
  }
  if (saved.nonce !== state) return redirect("/?authError=google_failed");

  const profile = await exchangeCode(code, googleRedirectUri(request));
  if (!profile || !profile.verified) return redirect("/?authError=google_failed");

  let user = getUser(profile.email);
  if (!user) {
    // New account via Google requires a valid invite code (entered pre-redirect).
    if (!isInviteValid(saved.invite)) return redirect("/?authError=invite_required");
    createOAuthUser(profile.email, profile.name, "founder");
    user = getUser(profile.email);
    if (!user) return redirect("/?authError=google_failed");
  }

  const { token, expiresAt } = createSession(user.email);
  setSessionCookie(cookies, request, token, expiresAt);
  return redirect("/");
};
