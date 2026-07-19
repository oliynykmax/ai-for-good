import React from "react";
import type { Personality, StateKey } from "../../lib/types";

/* ---------- Palette: reads from DESIGN.md tokens defined in :root ---------- */
export const C = {
  blue: "var(--brand-blue)",
  red: "var(--brand-red)",
  yellow: "var(--brand-yellow)",
  black: "oklch(8% 0.008 250)",
  white: "var(--ink)",
  ink: "var(--ink)",
  sub: "var(--ink-sub)",
  faint: "var(--ink-faint)",
  line: "var(--line)",
  card: "var(--surface-card)",
  bg: "var(--surface-bg)",
  sidebar: "var(--surface-sidebar)",
  bubble: "var(--bubble-user)",
};

/* ---------- Persona overlays (display metadata only) ----------
   The prompt text for each persona lives on the server
   (api/founder-os/chat.ts); the client only sends the enum. */
export const PERSONALITIES: Record<Personality, { label: string; color: string; desc: string }> = {
  none: { label: "None", color: C.faint, desc: "Just you — no persona overlay" },
  paul: { label: "Paul", color: C.yellow, desc: "Paul Graham — direct, Y Combinator wisdom" },
  marten: { label: "Mårten", color: C.blue, desc: "Mårten Mickos — MySQL CEO, servant leadership" },
};

/* Posture prompt text lives on the server (api/founder-os/chat.ts POSTURE_PROMPTS);
   the client only needs each state's label + accent color. */
export const STATES: Record<StateKey, { label: string; color: string }> = {
  panic: { label: "Panicking", color: C.red },
  thinking: { label: "Thinking it through", color: C.blue },
  venting: { label: "Venting", color: C.yellow },
};

const THEME_COLOR: Record<string, string> = { Runway: C.red, Hiring: C.blue, Cofounder: C.yellow, Product: C.blue, "Self-doubt": C.red, Fundraise: C.yellow, Growth: C.blue };
export const themeColor = (t: string) => THEME_COLOR[t] || C.blue;

/* ---------- Founder-OS view types ---------- */
export type ThemeArc = { name: string; arc: number[] };

export type Team = {
  id: string;
  name: string;
  company: string;
  live?: boolean;
  temp: number[];
  trend: "tenser" | "calmer" | "steady" | "quiet";
  theme: string;
  openWith: string;
};

export type Persona = "founder" | "coach";
export type View = "chat" | "reflections";
export type ActiveTarget = { fresh?: boolean; _t?: number; id?: string; checkin?: boolean };

/* ---------- Temperature scale ----------
   0 = quiet → needs-attention · 1 = Stable · 2 = Monitor · 3 = Needs-attention */
export const TEMP_STABLE = "oklch(44% 0.012 255)";
export const TEMP_MONITOR = C.yellow;
export const TEMP_NEEDS_ATTENTION = C.red;
export const tempColor = (v: number) => (v >= 3 || v === 0) ? TEMP_NEEDS_ATTENTION : v === 2 ? TEMP_MONITOR : TEMP_STABLE;
export const tempLabel = (v: number) => v === 0 ? "Needs attention (quiet)" : v >= 3 ? "Needs attention" : v === 2 ? "Monitor" : "Stable";
export const signalTemp = (score?: number) => score == null ? 0 : score >= 70 ? 3 : score >= 40 ? 2 : 1;
export const signalLabel = (score?: number) => tempLabel(signalTemp(score));
export const signalColor = (score?: number) => tempColor(signalTemp(score));
export const splitCheckinPrompt = (prompt: string) => {
  const [summary, signal] = prompt.split(/\nSignal:\s*/);
  return { summary: summary.trim(), signal: signal?.trim() || "" };
};

/* ---------- Shared style tokens & tiny components ---------- */
export const navLabel: React.CSSProperties = { color: C.faint, fontSize: 9.5, letterSpacing: 2, textTransform: "uppercase", fontWeight: 800, margin: "20px 8px 8px" };
export const navItem: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, width: "100%", border: "none", cursor: "pointer", color: C.ink, textAlign: "left", borderRadius: 10, padding: "12px 12px", background: "transparent", fontWeight: 600, fontSize: 14 };
export const kicker: React.CSSProperties = { color: C.faint, fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase", fontWeight: 700, margin: 0 };
export const wordmarkType: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 900,
  fontSize: 22,
  lineHeight: 0.94,
  letterSpacing: "-0.035em",
  color: C.ink,
  fontVariationSettings: '"opsz" 36',
};

export const Glyph = ({ children }: { children: React.ReactNode }) => <span style={{ width: 20, textAlign: "center", color: C.sub, fontSize: 15 }}>{children}</span>;
export const Stat = ({ children, c = C.white }: { children: React.ReactNode; c?: string }) => <strong style={{ color: c }}>{children}</strong>;
export const Legend = ({ c, l }: { c: string; l: string }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><span style={{ width: 14, height: 14, borderRadius: 4, background: c }} /> {l}</span>
);
export const Scroll = ({ children }: { children: React.ReactNode }) => <div style={{ flex: 1, overflowY: "auto" }}>{children}</div>;

/* ---------- Markdown → HTML for assistant messages ---------- */
export function formatMarkdown(text: string): string {
  let out = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  out = out
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>")
    .replace(/^---$/gm, "<hr>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/((?:<li>.*<\/li>\n?)+)/g, "<ul>$1</ul>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br>");
  return "<p>" + out + "</p>";
}

export function titleFrom(s: string): string {
  if (!s) return "New conversation";
  const words = s.split(/\s+/);
  const w = words.slice(0, 6).join(" ");
  return w.charAt(0).toUpperCase() + w.slice(1) + (words.length > 6 ? "…" : "");
}

/* Injected once at the message-list level, not per message. */
export const markdownStyles = `h1,h2,h3{font-weight:600;margin:0 0 8px;line-height:1.3}h1{font-size:1.3em}h2{font-size:1.15em}h3{font-size:1.05em}p{margin:0 0 8px}p:last-child{margin:0}strong{font-weight:700;color:#ECEEF2}em{font-style:italic}ul,ol{padding-left:18px;margin:4px 0 8px}li{margin:2px 0}hr{border:none;border-top:1px solid rgba(255,255,255,.1);margin:12px 0}br{display:inline}`;

export const CSS = `
.rise { animation: rise .5s cubic-bezier(.2,.7,.2,1) both; }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.tile { transition: transform .16s ease; }
.tile:hover { transform: translateY(-1px); }
.navitem:hover { background: rgba(255,255,255,0.05)!important; }
.row:hover { background: rgba(255,255,255,.04)!important; }
.newbtn:hover { opacity: .9; }
.composer-box:focus-within { border-color: var(--brand-blue)!important; }
.send-button {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  display: grid;
  place-items: center;
  margin-bottom: 0;
  border: 1px solid rgba(253, 99, 96, 0.42);
  border-radius: 10px;
  background: var(--brand-red);
  color: oklch(9% 0.008 250);
  cursor: pointer;
  font: 900 22px/1 var(--font-family);
  box-shadow: 0 10px 22px rgba(253, 99, 96, 0.18);
  transition: transform .14s ease, background .14s ease, border-color .14s ease, opacity .14s ease, box-shadow .14s ease;
}
.send-button span {
  transform: translateY(-1px);
}
.send-button:hover:not(:disabled) {
  transform: translateY(-1px);
  background: oklch(70% 0.19 27);
  box-shadow: 0 14px 28px rgba(253, 99, 96, 0.22);
}
.send-button:focus-visible {
  outline: 2px solid var(--brand-yellow);
  outline-offset: 3px;
}
.send-button:disabled {
  cursor: default;
  opacity: .38;
  background: transparent;
  color: var(--ink-faint);
  border-color: var(--line-strong);
  box-shadow: none;
}
.pulse-dot { animation: pulse-dot 1.4s cubic-bezier(.25,1,.5,1) infinite; }
@keyframes pulse-dot {
  0%, 100% { opacity: 0.45; transform: scale(0.85); }
  50%      { opacity: 1;    transform: scale(1.15); }
}
@media (max-width: 700px) {
  .sidebar-collapse-button {
    position: fixed!important;
    top: 12px!important;
    left: 12px!important;
    z-index: 80!important;
    background: var(--surface-card)!important;
    opacity: 1!important;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pulse-dot, .rise { animation: none!important; }
}
`;
