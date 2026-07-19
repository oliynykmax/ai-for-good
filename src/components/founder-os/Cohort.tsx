import React, { useMemo } from "react";
import type { Decision, Checkin } from "../../lib/types";
import {
  C, kicker, themeColor, splitCheckinPrompt, signalTemp, signalLabel, signalColor,
  tempColor, tempLabel, Stat, Legend,
  TEMP_STABLE, TEMP_MONITOR, TEMP_NEEDS_ATTENTION,
} from "./shared";
import type { Team, ThemeArc } from "./shared";
import { seedTeams, WEEKS } from "./seed";

/* ---------------- Coach: cohort heatmap ---------------- */
export function Cohort({ onPick, liveThemes, liveCheckins }: { onPick: (t: Team) => void; liveThemes: ThemeArc[]; liveCheckins: Checkin[] }) {
  const liveTop = useMemo(() => liveThemes.toSorted((a, b) => (b.arc[14] ?? 0) - (a.arc[14] ?? 0))[0], [liveThemes]);
  const latestCheckin = liveCheckins[0];
  const latestCheckinParts = latestCheckin ? splitCheckinPrompt(latestCheckin.prompt) : null;
  const teams: Team[] = seedTeams.map((t) => t.live
    ? {
      ...t,
      theme: latestCheckin?.theme || liveTop?.name || t.theme,
      temp: [...t.temp.slice(0, 14), latestCheckin ? signalTemp(latestCheckin.mood) : 0],
      openWith: latestCheckin
        ? `Open with latest check-in signal: ${latestCheckinParts?.summary || latestCheckin.prompt}`
        : t.openWith,
    }
    : t);
  const needAttention = teams.filter((t) => (t.temp[5] ?? 0) >= 2 || t.temp[5] === 0);

  return (
    <div className="rise" style={{ maxWidth: 920, margin: "0 auto", padding: "60px 28px 90px" }}>
      <p style={kicker}>The cohort, this week</p>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(2.4rem, 5vw, 3.4rem)", lineHeight: 0.96, letterSpacing: "-0.04em", margin: "10px 0 16px", color: C.ink, fontVariationSettings: '"opsz" 60' }}>Where to put your attention.</h1>
      <p style={{ margin: "0 0 32px", fontFamily: "var(--font-serif)", fontSize: 19, lineHeight: 1.5, color: C.ink, fontVariationSettings: '"opsz" 28' }}>
        Emotional temperature by team. <Stat c={C.red}>{needAttention.length}</Stat> of <Stat>{teams.length}</Stat> need attention this week.
      </p>

      <div style={{ overflowX: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "11rem repeat(15, 24px)", alignItems: "center", gap: 3, minWidth: 540 }}>
          <div />
          {WEEKS.map((w) => <div key={w} style={{ textAlign: "center", fontSize: 12, color: C.faint, padding: "6px 0", letterSpacing: 0.4 }}>{w}</div>)}
          {teams.map((t) => (
            <React.Fragment key={t.id}>
              <button type="button" onClick={() => onPick(t)} className="row" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, background: "none", border: "none", cursor: "pointer", color: C.ink, textAlign: "left", padding: "6px 8px", borderRadius: 6 }}>
                {t.live && <span style={{ fontSize: 12, fontWeight: 800, color: "oklch(13% 0.008 250)", background: C.ink, borderRadius: 3, padding: "1px 5px", letterSpacing: 1.2 }}>LIVE</span>}
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14, fontWeight: 600 }}>{t.name}</span>
              </button>
              {t.temp.map((v, i) => (
                <button
                  type="button"
                  key={WEEKS[i]}
                  onClick={() => onPick(t)}
                  title={`${t.name} · ${WEEKS[i]} · ${tempLabel(v)}`}
                  style={{ display: "block", height: 24, width: 24, borderRadius: 3, border: "none", cursor: "pointer", background: tempColor(v), margin: 0 }}
                />
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 18, marginTop: 18, flexWrap: "wrap", alignItems: "center", fontSize: 13, color: C.sub }}>
        <Legend c={TEMP_STABLE} l="Stable" />
        <Legend c={TEMP_MONITOR} l="Monitor" />
        <Legend c={TEMP_NEEDS_ATTENTION} l="Needs attention" />
        <span style={{ color: C.faint, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 13.5, fontVariationSettings: '"opsz" 18' }}>Quiet rows count as needs-attention. Silence is a signal.</span>
      </div>

      {needAttention.length >= 2 && (
        <div style={{ marginTop: 28, background: C.yellow, color: "oklch(13% 0.008 250)", borderRadius: 8, padding: "16px 20px" }}>
          <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: 2.2, textTransform: "uppercase" }}>Pattern</p>
          <p style={{ margin: "6px 0 0", fontSize: 15.5, lineHeight: 1.5, fontWeight: 600 }}>
            {needAttention.length} of {teams.length} founders need attention this week. Consider a group session before the 1:1s.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------- Coach: per-founder card ---------------- */
export function FounderCard({ team, onBack, liveDecisions, liveCheckins }: { team: Team; onBack: () => void; liveDecisions: Decision[]; liveCheckins: Checkin[] }) {
  const arrow = ({ tenser: "↗", calmer: "↘", steady: "→", quiet: "•" } as const)[team.trend] || "→";
  const arrowColor = ({ tenser: C.red, calmer: C.blue, steady: C.sub, quiet: C.faint } as const)[team.trend] || C.sub;
  const openLoops = team.live ? liveDecisions.filter((d) => d.status === "open") : [];
  const latestCheckin = team.live ? liveCheckins[0] : null;
  const latestCheckinParts = latestCheckin ? splitCheckinPrompt(latestCheckin.prompt) : null;

  return (
    <div className="rise" style={{ maxWidth: 640, margin: "0 auto", padding: "26px 28px 90px" }}>
      <button
        type="button"
        onClick={onBack}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          marginLeft: -10,
          marginBottom: 22,
          minHeight: 46,
          padding: "11px 18px",
          borderRadius: 13,
          border: `1px solid rgba(255,255,255,0.16)`,
          background: "rgba(255,255,255,0.05)",
          color: C.white,
          cursor: "pointer",
          fontSize: 14,
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: 0.25,
          boxShadow: "0 8px 20px rgba(0,0,0,0.28)",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 8,
            height: 8,
            borderLeft: `1.8px solid ${C.ink}`,
            borderBottom: `1.8px solid ${C.ink}`,
            transform: "rotate(45deg)",
            marginLeft: 1,
          }}
        />
        Back
      </button>

      <h1 style={{ margin: "0 0 4px", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(2.4rem, 5vw, 3.4rem)", lineHeight: 0.96, letterSpacing: "-0.04em", color: C.ink, fontVariationSettings: '"opsz" 60' }}>
        {team.name}
        {team.live && <span style={{ marginLeft: 14, fontSize: 12, fontWeight: 800, letterSpacing: 1.6, color: "oklch(13% 0.008 250)", background: C.ink, borderRadius: 4, padding: "3px 8px", verticalAlign: "0.45em" }}>LIVE</span>}
      </h1>
      <p style={{ margin: "0 0 32px", color: C.faint, fontSize: 13.5 }}>{team.company}</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 24, paddingBottom: 22, borderBottom: `1px solid ${C.line}` }}>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.faint, marginBottom: 8 }}>Status</div>
          <div style={{ fontSize: 17, fontWeight: 600, color: tempColor(team.temp[5] ?? 0) }}>{tempLabel(team.temp[5] ?? 0)}</div>
        </div>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.faint, marginBottom: 8 }}>Trend</div>
          <div style={{ fontSize: 17, fontWeight: 600, color: arrowColor }}>{arrow} {team.trend}</div>
        </div>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.faint, marginBottom: 8 }}>Theme</div>
          <div style={{ fontSize: 17, fontWeight: 600, color: themeColor(team.theme) }}>{team.theme}</div>
        </div>
      </div>

      <div style={{ marginTop: 32, maxWidth: 540 }}>
        <span style={{ display: "block", fontSize: 10.5, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.faint, marginBottom: 10 }}>Open with</span>
        <p style={{ margin: 0, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 19, lineHeight: 1.5, color: C.ink, fontVariationSettings: '"opsz" 22' }}>{team.openWith}</p>
      </div>

      {latestCheckin && (
        <div style={{ marginTop: 28, padding: "16px 18px", border: `1px solid ${C.line}`, borderRadius: 8, background: "rgba(255,255,255,0.035)" }}>
          <span style={{ display: "block", fontSize: 10.5, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.faint, marginBottom: 8 }}>Latest check-in</span>
          <p style={{ margin: 0, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 17, lineHeight: 1.5, color: C.ink, fontVariationSettings: '"opsz" 22' }}>{latestCheckinParts?.summary}</p>
          {latestCheckin.mood != null && (
            <p style={{ margin: "10px 0 0", color: signalColor(latestCheckin.mood), fontSize: 13, fontWeight: 800 }}>
              {signalLabel(latestCheckin.mood)} · {latestCheckin.mood}/100{latestCheckinParts?.signal ? ` — ${latestCheckinParts.signal}` : ""}
            </p>
          )}
        </div>
      )}

      {team.live && openLoops.length > 0 && (
        <>
          <p style={{ ...kicker, marginTop: 36, marginBottom: 14 }}>Still open for them</p>
          <ol style={{ margin: 0, padding: 0, listStyle: "none", borderTop: `1px solid ${C.line}` }}>
            {openLoops.map((d) => (
              <li key={d.id} style={{ display: "grid", gridTemplateColumns: "5rem 1fr auto", alignItems: "baseline", gap: 16, padding: "13px 0", borderBottom: `1px solid ${C.line}`, fontSize: 14.5, lineHeight: 1.5 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase", color: C.yellow }}>Open</span>
                <span style={{ color: C.ink }}>{d.summary}</span>
                <span style={{ fontSize: 12, color: C.faint }}>{d.door}</span>
              </li>
            ))}
          </ol>
        </>
      )}

      <p style={{ color: C.faint, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 13.5, marginTop: 36, paddingTop: 18, borderTop: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 8, fontVariationSettings: '"opsz" 18' }}>
        <span style={{ width: 6, height: 6, borderRadius: 9, background: C.blue, flexShrink: 0 }} />
        Shared by the founder. Themes and trends only, never raw transcripts.
      </p>
    </div>
  );
}
