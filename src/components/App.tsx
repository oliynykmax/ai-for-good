import React, { useState, useCallback, useEffect, useRef } from "react";
import SprintBuddyCube from "./SprintBuddyCube";
import FounderOS from "./FounderOS";
import { loadUserData, initUser, type UserData } from "../lib/persistence";
import { authClient } from "../lib/auth-client";

function setInviteCookie(code: string) {
  // Non-secret, short-lived gate read by the server's create-user hook.
  document.cookie = `sb_invite=${encodeURIComponent(code)}; path=/; max-age=600; samesite=lax`;
}

function roleOf(user: unknown): Role {
  // better-auth's session user type doesn't declare `role`; read it defensively.
  return (user as { role?: string | null } | null)?.role === "organizer" ? "organizer" : "founder";
}

type Role = "founder" | "organizer";

type AuthUser = {
  email: string;
  role: Role;
  name: string;
};

const STARTUP_TIPS = [
  "If your roadmap needs a legend, it is not a roadmap. It is a treasure map with burn rate.",
  "Talk to one customer before adding one feature. The feature will wait. The customer may not.",
  "A tiny launch beats a perfect secret. Secrets do not compound.",
  "If the metric only goes up in slides, it is probably a decorative metric.",
  "Write the awkward email while the coffee is still hot. Momentum has a short attention span.",
  "Your cofounder cannot read your mind. This is unfortunate, but currently still true.",
  "Do the boring distribution work. The product fairy has limited office hours.",
  "If everyone is aligned except reality, invite reality to the next standup.",
  "Aalti note: vibes are not a financing instrument.",
  "The best MVP is embarrassing in the exact places customers do not care about.",
  "If a feature needs a meeting to explain why it matters, it is applying for deletion.",
  "Replace one strategy document with one uncomfortable user call.",
  "Your pitch deck is not traction. It is traction cosplay with nicer fonts.",
  "The customer who sends a calendar invite is worth ten who say 'interesting'.",
  "A deadline without an owner is just a calendar decoration.",
  "If you cannot name the riskiest assumption, the riskiest assumption is you.",
  "The fastest way to settle a debate is to let reality vote by Friday.",
  "Never confuse a prettier mockup with a stronger signal.",
  "If the answer is 'we need more data', ask what decision the data would actually change.",
  "Your users are not hiding in the Notion doc. Tragic, but actionable.",
  "If nobody is slightly annoyed by the scope cut, you probably did not cut enough.",
  "Investor feedback is useful. Customer behavior is evidence.",
  "Sleep is not a vanity metric.",
  "The meeting starts when someone says the uncomfortable sentence.",
  "If the launch plan depends on everyone remembering everything, Aalti has concerns.",
  "Good founder energy: stubborn about the mission, suspicious of the current plan.",
  "Aalti's favorite KPI is things learned the hard way before spending money.",
  "A roadmap is a hypothesis wearing office clothes.",
  "If a channel only works when the founder personally begs, congratulations, you found the starting point.",
  "The market does not owe your clever idea a standing ovation.",
  "Aalti checked: the user still has not read the onboarding copy.",
  "A beautiful dashboard cannot rescue a confused customer.",
  "One paying user is louder than twenty polite compliments.",
  "If the problem is urgent, someone has already hacked together a bad workaround. Go find it.",
  "Aalti recommends fewer promises and more receipts.",
  "The best cofounder conversation is the one you stop rehearsing and actually have.",
  "If your product only works in the demo, your demo is the product. Awkward.",
  "Cut the feature that sounds impressive but changes no behavior.",
];

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [buddyStage, setBuddyStage] = useState<"login" | "docked">("login");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  const enterApp = useCallback(async (authUser: AuthUser) => {
    try {
      await initUser(authUser.email, authUser.name, authUser.role);
      if (authUser.role === "founder") {
        setUserData(await loadUserData(authUser.email));
      }
    } catch {
      // Persistence hiccup shouldn't block entry; the app degrades gracefully.
    }
    setUser(authUser);
    setBuddyStage("docked");
  }, []);

  useEffect(() => {
    // Surface an OAuth error Better Auth passes back as ?error=... and clean the URL.
    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
      setLoginError("Sign-in failed. If creating a new account, a valid invite code is required.");
      window.history.replaceState({}, "", window.location.pathname);
    }

    fetch("/api/config")
      .then((r) => r.json())
      .then((c: { googleEnabled?: boolean }) => setGoogleEnabled(Boolean(c.googleEnabled)))
      .catch(() => {});

    authClient
      .getSession()
      .then(async ({ data }) => {
        if (data?.user?.email) {
          await enterApp({ email: data.user.email, name: data.user.name ?? data.user.email, role: roleOf(data.user) });
        }
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [enterApp]);

  const handleGoogle = useCallback(async () => {
    // Signup via Google needs a valid invite; existing users log in with one click.
    if (mode === "signup" && inviteCode.length !== 6) {
      setLoginError("Enter your 6-character invite code before continuing with Google.");
      return;
    }
    if (inviteCode.length === 6) setInviteCookie(inviteCode);
    await authClient.signIn.social({ provider: "google", callbackURL: "/" });
  }, [mode, inviteCode]);

  const handleSignOut = useCallback(async () => {
    setUser(null);
    setUserData(null);
    setBuddyStage("login");
    authClient.signOut().catch(() => {});
  }, []);

  const handleSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setLoginError(null);

    const em = email.trim().toLowerCase();
    try {
      if (mode === "signup") {
        setInviteCookie(inviteCode.trim());
        const { data, error } = await authClient.signUp.email({
          email: em,
          password,
          name: name.trim(),
          // Forwarded to the server invite-gating hook via request body.
          inviteCode: inviteCode.trim().toUpperCase(),
        } as Parameters<typeof authClient.signUp.email>[0]);
        if (error || !data?.user) {
          setLoginError(error?.message ?? "Could not create account.");
          setLoading(false);
          return;
        }
        await enterApp({ email: data.user.email, name: data.user.name ?? em, role: roleOf(data.user) });
      } else {
        const { data, error } = await authClient.signIn.email({ email: em, password });
        if (error || !data?.user) {
          setLoginError(error?.message ?? "Invalid email or password.");
          setLoading(false);
          return;
        }
        await enterApp({ email: data.user.email, name: data.user.name ?? em, role: roleOf(data.user) });
      }
    } catch {
      setLoginError("Network error. Please try again.");
    }
    setLoading(false);
  }, [mode, email, password, name, inviteCode, enterApp]);

  if (checking) {
    return (
      <main className="login-screen" aria-busy="true">
        <div className="login-panel" style={{ display: "grid", placeItems: "center", minHeight: "60vh", margin: "auto" }}>
          <div className="pulse-dot" style={{ width: 12, height: 12, borderRadius: 12, background: "var(--brand-blue)" }} />
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <>
        <main className="login-screen">
          <section className="login-hero" aria-label="Sprint Buddy login">
            <div className="login-mascot-panel" aria-hidden="true">
              <div className="login-halo" />
              <div className="login-mascot login-mascot-anchor" />
            </div>
            <div className="login-panel" aria-labelledby="login-title">
              <span className="login-brandmark">{mode === "signup" ? "Create account" : "Welcome back"}</span>
              <h1 id="login-title" className="login-title">
                <span className="login-title-line login-title-line--buddy">Sprint Buddy</span>
                <span className="login-title-divider" aria-hidden="true">x</span>
                <span className="login-title-line login-title-line--os">Founder OS</span>
              </h1>
              <p style={{ margin: "-8px 0 18px", color: "var(--ink-sub)", fontSize: 14, lineHeight: 1.5 }}>
                {mode === "signup" ? "Create your Sprint Buddy account." : "Meet Aalti!"}
              </p>

              <form className="login-form" onSubmit={handleSubmit}>
                {mode === "signup" && (
                  <label className="login-field">
                    <span>Full name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      autoComplete="name"
                      required
                    />
                  </label>
                )}
                <label className="login-field">
                  <span>Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </label>
                <label className="login-field">
                  <span>Password</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    minLength={mode === "signup" ? 8 : undefined}
                    required
                  />
                </label>
                {mode === "signup" && (
                  <div className="login-field">
                    <span>Invite code</span>
                    <CodeInput value={inviteCode} onChange={setInviteCode} />
                  </div>
                )}
                {loginError && <p className="login-error" role="alert">{loginError}</p>}
                <button className="login-submit" type="submit" disabled={loading}>
                  {loading ? "Loading..." : mode === "signup" ? "Create account" : "Continue"}
                </button>
                {googleEnabled && (
                  <>
                    <div className="login-divider"><span>or</span></div>
                    <button className="login-google" type="button" onClick={handleGoogle} disabled={loading}>
                      <svg className="login-google-icon" viewBox="0 0 18 18" aria-hidden="true">
                        <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/>
                        <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.34A9 9 0 0 0 9 18z"/>
                        <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.94H.96a9 9 0 0 0 0 8.12l3.01-2.34z"/>
                        <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.47.9 11.43 0 9 0A9 9 0 0 0 .96 4.94l3.01 2.34C4.68 5.16 6.66 3.58 9 3.58z"/>
                      </svg>
                      Continue with Google
                    </button>
                  </>
                )}
                <div className="login-meta" style={{ justifyContent: "center", marginTop: 12 }}>
                  <button
                    className="login-forgot"
                    type="button"
                    onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setLoginError(null); }}
                  >
                    {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </main>
        <PersistentBuddy stage={buddyStage} />
      </>
    );
  }

  if (user.role === "organizer") {
    return (
      <>
        <FounderOS persona="coach" userEmail={user.email} onSignOut={handleSignOut} />
        <PersistentBuddy stage={buddyStage} />
      </>
    );
  }

  return (
    <>
      <FounderOS
        key={user.email}
        persona="founder"
        userEmail={user.email}
        initialData={userData || undefined}
        onSignOut={handleSignOut}
      />
      <PersistentBuddy stage={buddyStage} />
    </>
  );
}

const CODE_LEN = 6;

function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const chars = Array.from({ length: CODE_LEN }, (_, i) => value[i] ?? "");

  const setAt = (i: number, ch: string) => {
    const next = chars.slice();
    next[i] = ch;
    onChange(next.join("").slice(0, CODE_LEN));
  };

  const handleChange = (i: number, raw: string) => {
    // Single-box typing; whole-code paste is handled by handlePaste.
    const clean = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 1);
    if (!clean) return;
    setAt(i, clean);
    if (i < CODE_LEN - 1) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (chars[i]) {
        setAt(i, "");
      } else if (i > 0) {
        setAt(i - 1, "");
        refs.current[i - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && i > 0) {
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < CODE_LEN - 1) {
      refs.current[i + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const clean = e.clipboardData.getData("text").replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, CODE_LEN);
    if (clean) {
      onChange(clean);
      refs.current[Math.min(clean.length, CODE_LEN - 1)]?.focus();
    }
  };

  return (
    <div className="code-boxes" role="group" aria-label="6-character invite code">
      {chars.map((ch, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          className="code-box"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={1}
          value={ch}
          aria-label={`Invite code character ${i + 1}`}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          required
        />
      ))}
    </div>
  );
}

function PersistentBuddy({ stage }: { stage: "login" | "docked" }) {
  const [tipIndex, setTipIndex] = useState(0);
  const [tipVisible, setTipVisible] = useState(false);
  const [reaction, setReaction] = useState<"wink" | "look-down" | "look-up" | null>(null);
  const isDocked = stage === "docked";

  useEffect(() => {
    if (!tipVisible) return;
    const timeout = window.setTimeout(() => setTipVisible(false), 7500);
    return () => window.clearTimeout(timeout);
  }, [tipVisible, tipIndex]);

  const showTip = useCallback(() => {
    setTipIndex((current) => tipVisible ? (current + 1) % STARTUP_TIPS.length : current);
    setTipVisible(true);
    setReaction((current) => current === "wink" ? "look-up" : "wink");
  }, [tipVisible]);

  return (
    <div className={`persistent-buddy persistent-buddy--${stage}`} aria-hidden={isDocked ? undefined : "true"}>
      {isDocked && tipVisible && (
        <div className="buddy-tip" role="status">
          <span className="buddy-tip-arrow" aria-hidden="true" />
          <p>{STARTUP_TIPS[tipIndex]}</p>
        </div>
      )}
      <SprintBuddyCube
        compact={isDocked}
        size="var(--buddy-size)"
        onTip={isDocked ? showTip : undefined}
        reaction={reaction}
      />
    </div>
  );
}
