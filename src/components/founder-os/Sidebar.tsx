import React from "react";
import type { Thread } from "../../lib/types";
import { C, PERSONALITIES, navLabel, navItem, wordmarkType, Glyph } from "./shared";
import type { Persona, View, ActiveTarget, Team } from "./shared";
import { seedTeams } from "./seed";

type SidebarProps = {
  persona: Persona;
  view: View;
  active: ActiveTarget;
  threads: Thread[];
  coachTeam: Team | null;
  open: boolean;
  onToggle: () => void;
  checkinDone: boolean;
  onStartCheckin: () => void;
  onNew: () => void;
  onThread: (id: string) => void;
  onReflections: () => void;
  onSignOut?: () => void;
  signOutLabel: string;
  onPickTeam: (t: Team | null) => void;
};

export default function Sidebar({ persona, view, active, threads, coachTeam, open, onToggle, checkinDone, onStartCheckin, onNew, onThread, onReflections, onSignOut, signOutLabel, onPickTeam }: SidebarProps) {
  return (
    <aside
      aria-hidden={!open}
      style={{
        width: open ? 304 : 0,
        flexShrink: 0,
        background: C.sidebar,
        borderRight: open ? `1px solid var(--line-strong)` : "none",
        overflow: "hidden",
        transition: "width 220ms cubic-bezier(0.25, 1, 0.5, 1)",
      }}
    >
      <div style={{ width: 304, height: "100%", display: "flex", flexDirection: "column", padding: "24px 20px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", padding: "0 4px 28px" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
            <span style={{ ...wordmarkType, fontSize: 30, letterSpacing: "-0.045em", lineHeight: 0.9 }}>Founder</span>
            <span style={{ display: "inline-block", background: C.blue, padding: "2px 12px 5px", marginLeft: -5, marginTop: 1 }}>
              <span style={{ ...wordmarkType, color: "oklch(13% 0.008 250)", fontSize: 30, letterSpacing: "-0.045em", lineHeight: 0.9 }}>OS</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            tabIndex={open ? 0 : -1}
            className="navitem sidebar-collapse-button"
            style={{ marginTop: 8, marginRight: -2, background: "transparent", border: `1px solid var(--line)`, color: C.ink, cursor: "pointer", padding: "3px 10px 5px", fontSize: 22, lineHeight: 1, borderRadius: 8, width: "auto", fontWeight: 900, opacity: 0.35 }}
          >
            ‹
          </button>
        </div>

      {persona === "founder" ? (
        <>
          {checkinDone ? (
            <div className="navitem" style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", background: "transparent", border: "1px solid var(--line)", borderRadius: 12, padding: "12px 14px", fontWeight: 600, fontSize: 14, color: C.faint, marginBottom: 14, cursor: "default" }}>
              <span style={{ width: 7, height: 7, borderRadius: 9, background: "#7CB893", flexShrink: 0 }} />
              <span style={{ flex: 1, textAlign: "left", textDecoration: "line-through", textDecorationColor: "rgba(124, 184, 147, 0.6)" }}>Today's check-in</span>
              <span aria-hidden="true" style={{ color: "#7CB893", fontSize: 14, fontWeight: 800, lineHeight: 1, flexShrink: 0 }}>✓</span>
            </div>
          ) : (
            <button type="button" onClick={onStartCheckin} className="navitem" style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", background: "rgba(70, 165, 255, 0.12)", border: "1px solid rgba(70, 165, 255, 0.35)", borderRadius: 12, padding: "12px 14px", fontWeight: 700, fontSize: 14, cursor: "pointer", color: C.blue, marginBottom: 14 }}>
              <span style={{ width: 7, height: 7, borderRadius: 9, background: C.blue, flexShrink: 0 }} />
              <span style={{ flex: 1, textAlign: "left" }}>Today's check-in</span>
              <span style={{ width: 8, height: 8, borderRadius: 9, background: C.red, flexShrink: 0 }} />
            </button>
          )}

          <button type="button" onClick={onNew} className="newbtn" style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", background: C.white, color: C.black, border: "none", borderRadius: 12, padding: "14px 16px", fontWeight: 800, fontSize: 14.5, cursor: "pointer", letterSpacing: "0.01em" }}>
            <span style={{ fontSize: 20, lineHeight: 1, fontWeight: 900, marginRight: 2 }}>+</span> New conversation
          </button>

          <p style={{ ...navLabel, marginTop: 26 }}>Pick up where you left off</p>
          <div style={{ flex: 1, overflowY: "auto", margin: "0 -4px", padding: "0 4px" }}>
            {threads.map((t) => {
              const on = view === "chat" && active.id === t.id;
              return (
                <button key={t.id} type="button" onClick={() => onThread(t.id)} className="navitem" style={{ ...navItem, background: on ? "rgba(255,255,255,0.11)" : "transparent", fontWeight: on ? 600 : 500, padding: "12px 12px", fontSize: 14 }}>
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</span>
                  {t.personality && t.personality !== "none" && <span style={{ fontSize: 12, fontWeight: 800, color: C.faint, background: "rgba(255,255,255,0.10)", borderRadius: 4, padding: "2px 7px", flexShrink: 0, letterSpacing: 0.8, textTransform: "uppercase" }}>{PERSONALITIES[t.personality].label}</span>}
                  <span style={{ fontSize: 12, color: C.faint, fontWeight: 600 }}>{t.lastAt}</span>
                </button>
              );
            })}
          </div>

          <div style={{ borderTop: `2px solid var(--line-strong)`, paddingTop: 14, marginTop: 14 }}>
            <button type="button" onClick={onReflections} className="navitem" style={{ ...navItem, background: view === "reflections" ? "rgba(255,255,255,0.11)" : "transparent", fontWeight: 600, padding: "12px 12px", fontSize: 14 }}>
              <Glyph>◷</Glyph> <span>Reflections</span>
            </button>
            {onSignOut && (
              <button type="button" onClick={onSignOut} className="navitem" style={{ ...navItem, fontWeight: 600, padding: "12px 12px", fontSize: 14 }}>
                <Glyph>⎋</Glyph> <span>{signOutLabel}</span>
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <button type="button" onClick={() => onPickTeam(null)} className="navitem" style={{ ...navItem, marginBottom: 12, background: !coachTeam ? "rgba(255,255,255,0.11)" : "transparent", fontWeight: 600, padding: "12px 12px", fontSize: 14 }}>
            <Glyph>▦</Glyph> <span>Cohort heatmap</span>
          </button>
          <p style={{ ...navLabel, marginTop: 0 }}>Your cohort</p>
          <div style={{ flex: 1, overflowY: "auto", margin: "0 -4px", padding: "0 4px" }}>
            {seedTeams.map((t) => {
              const on = coachTeam && coachTeam.id === t.id;
              return (
                <button key={t.id} type="button" onClick={() => onPickTeam(t)} className="navitem" style={{ ...navItem, background: on ? "rgba(255,255,255,0.11)" : "transparent", fontWeight: on ? 600 : 500, padding: "12px 12px", fontSize: 14 }}>
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</span>
                  {t.live && <span style={{ fontSize: 12, fontWeight: 800, color: C.black, background: C.white, borderRadius: 4, padding: "2px 6px", letterSpacing: 0.4 }}>LIVE</span>}
                </button>
              );
            })}
          </div>
          <div style={{ borderTop: `2px solid var(--line-strong)`, paddingTop: 14, marginTop: 14 }}>
            {onSignOut && (
              <button type="button" onClick={onSignOut} className="navitem" style={{ ...navItem, fontWeight: 600, padding: "12px 12px", fontSize: 14 }}>
                <Glyph>⎋</Glyph> <span>{signOutLabel}</span>
              </button>
            )}
          </div>
        </>
      )}
      </div>
    </aside>
  );
}
