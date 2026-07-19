import React, { useMemo } from "react";
import type { Thread, Decision, Checkin } from "../../lib/types";
import { saveDecision } from "../../lib/persistence";
import { C, kicker, themeColor, splitCheckinPrompt, signalLabel, signalColor, Stat } from "./shared";
import type { ThemeArc } from "./shared";
import WorkingGenius from "./WorkingGenius";

type ReflectionsProps = {
  threads: Thread[];
  decisions: Decision[];
  setDecisions: React.Dispatch<React.SetStateAction<Decision[]>>;
  checkins: Checkin[];
  themes: ThemeArc[];
  visits: number;
  userEmail: string;
  initialWorkingGenius?: { primary: string; counts: Record<string, number>; completedAt: string };
};

export default function Reflections({ threads, decisions, setDecisions, checkins, themes, visits, userEmail, initialWorkingGenius }: ReflectionsProps) {
  const openCount = decisions.filter((d) => d.status === "open").length;
  const nextOpenDecision = decisions.find((d) => d.status === "open") || null;
  const latestCheckin = checkins[0] || null;
  const latestCheckinParts = latestCheckin ? splitCheckinPrompt(latestCheckin.prompt) : null;
  const topTheme = useMemo(() => {
    const m: Record<string, number> = {};
    threads.forEach((t) => { m[t.theme] = (m[t.theme] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  }, [threads]);

  const closeDecision = (decision: Decision) => {
    const outcome = window.prompt("What happened? Keep it short.", decision.outcome || "");
    if (outcome === null) return;
    const updated: Decision = {
      ...decision,
      status: "closed",
      outcome: outcome.trim() || "Closed after reflection.",
    };
    setDecisions((current) => current.map((item) => item.id === decision.id ? updated : item));
    if (userEmail) saveDecision(userEmail, updated).catch(() => {});
  };

  return (
    <div className="rise" style={{ maxWidth: 720, margin: "0 auto", padding: "60px 28px 90px" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(3rem, 6vw, 4.5rem)", lineHeight: 0.94, letterSpacing: "-0.04em", margin: "0 0 28px", color: C.ink, fontVariationSettings: '"opsz" 60' }}>Your week.</h1>

      <p style={{ margin: "0 0 48px", fontFamily: "var(--font-serif)", fontSize: 22, lineHeight: 1.5, color: C.ink, fontVariationSettings: '"opsz" 30' }}>
        You came here <Stat>{visits}</Stat> times. Most of it circled <Stat c={themeColor(topTheme)}>{topTheme}</Stat>. <Stat c={C.yellow}>{openCount}</Stat> {openCount === 1 ? "decision is" : "decisions are"} still open.
      </p>

      <div style={{ margin: "0 0 34px", display: "grid", gap: 12, padding: "18px 20px", border: `1px solid ${C.line}`, borderRadius: 8, background: "rgba(0,0,0,0.18)" }}>
        <p style={{ ...kicker }}>Pattern this week</p>
        <PatternLine
          label="You keep returning to"
          value={themes
            .filter((t) => (t.arc[t.arc.length - 1] ?? 0) > 0 || ["Research", "Team", "Direction"].includes(t.name))
            .slice(0, 3)
            .map((t) => t.name)
            .join(" / ") || topTheme}
        />
        <PatternLine
          label="Latest check-in signal"
          value={latestCheckin?.mood != null
            ? `${signalLabel(latestCheckin.mood)} · ${latestCheckin.mood}/100${latestCheckinParts?.signal ? ` — ${latestCheckinParts.signal}` : ""}`
            : latestCheckinParts?.summary || "No check-in signal yet"}
          color={latestCheckin?.mood != null ? signalColor(latestCheckin.mood) : C.sub}
        />
        <PatternLine
          label="Open loop to close next"
          value={nextOpenDecision ? `${nextOpenDecision.summary} (${nextOpenDecision.door})` : "No open decision logged"}
        />
      </div>

      <div style={{ margin: "0 0 34px", padding: "16px 18px", border: `1px solid ${C.line}`, borderRadius: 8, background: "rgba(255,255,255,0.035)" }}>
        <p style={{ ...kicker, marginBottom: 8 }}>Check-in memory</p>
        <p style={{ margin: 0, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 17, lineHeight: 1.5, color: C.ink, fontVariationSettings: '"opsz" 22' }}>
          {latestCheckin
            ? latestCheckinParts?.summary
            : "No completed check-ins yet. The next one will start building the founder profile."}
        </p>
        {latestCheckin?.mood != null && (
          <p style={{ margin: "10px 0 0", color: signalColor(latestCheckin.mood), fontSize: 13, fontWeight: 700 }}>
            {signalLabel(latestCheckin.mood)} · {latestCheckin.mood}/100{latestCheckinParts?.signal ? ` — ${latestCheckinParts.signal}` : ""}
          </p>
        )}
        <p style={{ margin: "8px 0 0", color: C.faint, fontSize: 12.5 }}>
          {checkins.length} {checkins.length === 1 ? "check-in" : "check-ins"} saved.
        </p>
      </div>

      <p style={{ ...kicker, margin: "0 0 14px" }}>On your mind</p>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", borderTop: `1px solid ${C.line}` }}>
        {themes.map((t) => <ThemeRow key={t.name} t={t} />)}
      </ul>

      <p style={{ ...kicker, marginTop: 44, marginBottom: 14 }}>Decisions</p>
      {decisions.length === 0 ? (
        <p style={{ margin: 0, paddingTop: 14, borderTop: `1px solid ${C.line}`, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 14.5, color: C.faint, fontVariationSettings: '"opsz" 18' }}>No decisions tracked yet. They'll appear here when you weigh one in chat.</p>
      ) : (
        <ol style={{ margin: 0, padding: 0, listStyle: "none", borderTop: `1px solid ${C.line}` }}>
          {decisions.map((d) => <DecisionRow key={d.id} d={d} onClose={closeDecision} />)}
        </ol>
      )}

      <WorkingGenius userEmail={userEmail} initial={initialWorkingGenius} />

      <p style={{ marginTop: 44, paddingTop: 22, borderTop: `1px solid ${C.line}`, color: C.faint, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 14, lineHeight: 1.5, fontVariationSettings: '"opsz" 18' }}>
        Open loops come back as soft check-ins in the chat. That is how they get closed.
      </p>
    </div>
  );
}

function PatternLine({ label, value, color = C.ink }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "11rem 1fr", gap: 16, alignItems: "baseline", fontSize: 14.5, lineHeight: 1.45 }}>
      <span style={{ color: C.faint, fontSize: 11, fontWeight: 800, letterSpacing: 1.3, textTransform: "uppercase" }}>{label}</span>
      <span style={{ color, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 17, fontVariationSettings: '"opsz" 22' }}>{value}</span>
    </div>
  );
}

function ThemeRow({ t }: { t: ThemeArc }) {
  const c = themeColor(t.name);
  const now = t.arc[t.arc.length - 1] ?? 0;
  const prev = t.arc[t.arc.length - 2] ?? 0;
  const dir = now > prev ? "rising" : now < prev ? "easing" : "steady";
  const max = Math.max(1, ...t.arc);
  const points = t.arc
    .map((v, i) => `${(i / Math.max(1, t.arc.length - 1)) * 60},${12 - (v / max) * 10}`)
    .join(" ");
  return (
    <li style={{ display: "grid", gridTemplateColumns: "9rem 1fr auto", alignItems: "baseline", gap: 18, padding: "14px 0", borderBottom: `1px solid ${C.line}`, fontSize: 15 }}>
      <strong style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 17, letterSpacing: "-0.005em", color: C.ink, fontVariationSettings: '"opsz" 14' }}>{t.name}</strong>
      <span style={{ fontStyle: "italic", color: C.sub, fontFamily: "var(--font-serif)", fontVariationSettings: '"opsz" 20' }}>is {dir}.</span>
      <svg width={72} height={18} viewBox="0 0 60 14" preserveAspectRatio="none" aria-hidden="true" style={{ display: "block" }}>
        <polyline points={points} fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </li>
  );
}

function DecisionRow({ d, onClose }: { d: Decision; onClose: (decision: Decision) => void }) {
  const statusColor = d.status === "closed" ? C.blue : C.yellow;
  return (
    <li style={{ display: "grid", gridTemplateColumns: "5rem 1fr auto", gap: 20, alignItems: "start", padding: "16px 0", borderBottom: `1px solid ${C.line}`, fontSize: 15, lineHeight: 1.5 }}>
      <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase", color: statusColor, paddingTop: 3 }}>{d.status === "closed" ? "Closed" : "Open"}</span>
      <div>
        <div style={{ color: C.ink }}>{d.summary}</div>
        {d.status === "closed" && d.outcome && (
          <em style={{ display: "block", marginTop: 4, fontFamily: "var(--font-serif)", fontStyle: "italic", color: C.sub, fontSize: 14.5, fontVariationSettings: '"opsz" 18' }}>{d.outcome}</em>
        )}
        <span style={{ display: "block", marginTop: 5, fontSize: 12, color: C.faint }}>{d.door} · {d.at}</span>
      </div>
      {d.status === "open" && (
        <button
          type="button"
          onClick={() => onClose(d)}
          className="navitem"
          style={{ border: `1px solid ${C.line}`, background: "transparent", color: C.sub, borderRadius: 8, padding: "7px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}
        >
          Mark closed
        </button>
      )}
    </li>
  );
}
