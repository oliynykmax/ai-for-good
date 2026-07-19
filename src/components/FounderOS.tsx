import React, { useState, useEffect } from "react";
import { saveDecision } from "../lib/persistence";
import type { Thread, Decision, Checkin, UserData, Door } from "../lib/types";
import { C, CSS, Scroll } from "./founder-os/shared";
import type { Persona, View, ActiveTarget, Team, ThemeArc } from "./founder-os/shared";
import { seedThreads, seedDecisions, seedThemes } from "./founder-os/seed";
import Sidebar from "./founder-os/Sidebar";
import Chat from "./founder-os/Chat";
import Reflections from "./founder-os/Reflections";
import { Cohort, FounderCard } from "./founder-os/Cohort";

/* ============================================================
   FOUNDER OS shell.

   Founder chat calls `/api/founder-os/chat`, which proxies to
   OpenClaw from the server and owns all system-prompt text.
   Chat errors are surfaced instead of silently swapping in
   demo content. Seed cohort data is fictional — no real PII.
   ============================================================ */

/* The local `themes` arc is a lightweight in-session visualization; a bump
   lands in this slot of the 15-week arc (current program week for the demo). */
const CURRENT_WEEK_SLOT = 5;

type FounderOSProps = {
  persona: Persona;
  userEmail?: string;
  initialData?: UserData;
  onSignOut?: () => void;
  signOutLabel?: string;
};

export default function FounderOS({ persona, userEmail, initialData, onSignOut, signOutLabel = "Sign out" }: FounderOSProps) {
  const [view, setView] = useState<View>("chat");
  const [active, setActive] = useState<ActiveTarget>({ fresh: true });
  const [coachTeam, setCoachTeam] = useState<Team | null>(null);

  const [threads, setThreads] = useState<Thread[]>(initialData?.threads || seedThreads);
  const [decisions, setDecisions] = useState<Decision[]>(initialData?.decisions || seedDecisions);
  const [checkins] = useState<Checkin[]>(initialData?.checkins || []);
  const [themes, setThemes] = useState<ThemeArc[]>(seedThemes);
  const [visits, setVisits] = useState(initialData?.visits ?? 4);

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    if (window.matchMedia("(max-width: 700px)").matches) return false;
    const saved = window.localStorage.getItem("founderos:sidebar");
    return saved === null ? true : saved === "1";
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(max-width: 700px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setSidebarOpen(false);
    };
    if (media.matches) setSidebarOpen(false);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("founderos:sidebar", sidebarOpen ? "1" : "0");
    }
  }, [sidebarOpen]);
  const toggleSidebar = () => setSidebarOpen((v) => !v);

  /* Today's check-in: once a day, persists via date-keyed localStorage */
  const todayKey = `founderos:checkin:${new Date().toISOString().slice(0, 10)}`;
  const [checkinDoneToday, setCheckinDoneToday] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(todayKey) === "1";
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (checkinDoneToday) window.localStorage.setItem(todayKey, "1");
  }, [checkinDoneToday, todayKey]);
  const startCheckin = () => {
    if (checkinDoneToday) return;
    setView("chat");
    setActive({ checkin: true, _t: Date.now() });
  };
  const markCheckinDone = () => setCheckinDoneToday(true);

  const bumpTheme = (name: string) => setThemes((prev) => {
    const i = prev.findIndex((t) => t.name === name);
    if (i === -1) return [...prev, { name, arc: [...Array(14).fill(0), 1] }];
    const next = prev.map((t) => ({ ...t, arc: [...t.arc] }));
    next[i].arc[CURRENT_WEEK_SLOT] += 1;
    return next;
  });
  const addDecision = (d: { summary: string; door: Door; theme: string }) => {
    const id = "d" + Date.now();
    const decision = { ...d, id, status: "open" as const, at: "today" };
    setDecisions((prev) => [decision, ...prev]);
    if (userEmail) saveDecision(userEmail, decision).catch(() => {});
  };
  const newChat = () => { setView("chat"); setActive({ fresh: true, _t: Date.now() }); };

  const activeKey = active.id || (active.fresh ? "fresh" + (active._t || "") : "x");

  return (
    <div style={{ display: "flex", height: "100vh", background: C.bg, color: C.ink, fontFamily: "var(--font-family)", overflow: "hidden", ["--col-pad-left" as string]: sidebarOpen ? "24px" : "60px" } as React.CSSProperties}>
      <style>{CSS}</style>

      <Sidebar
        persona={persona} view={view} active={active} threads={threads}
        coachTeam={coachTeam}
        open={sidebarOpen} onToggle={toggleSidebar}
        checkinDone={checkinDoneToday}
        onStartCheckin={startCheckin}
        onNew={newChat}
        onThread={(id) => { setView("chat"); setActive({ id }); }}
        onReflections={() => setView("reflections")}
        onSignOut={onSignOut}
        signOutLabel={signOutLabel}
        onPickTeam={setCoachTeam}
      />

      <main style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
        {!sidebarOpen && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="navitem sidebar-collapse-button"
            style={{
              position: "absolute",
              top: 12,
              left: 12,
              zIndex: 30,
              width: 40,
              height: 40,
              background: C.card,
              border: "1px solid var(--line-strong)",
              borderRadius: 10,
              color: C.ink,
              cursor: "pointer",
              fontSize: 22,
              fontWeight: 900,
              lineHeight: 1,
              display: "grid",
              placeItems: "center",
              padding: 0,
            }}
          >
            ›
          </button>
        )}
        {persona === "founder" && view === "chat" && (
          <Chat
            key={activeKey}
            active={active} threads={threads} setThreads={setThreads}
            bumpTheme={bumpTheme} addDecision={addDecision}
            setVisits={setVisits}
            markCheckinDone={markCheckinDone}
            userEmail={userEmail}
          />
        )}
        {persona === "founder" && view === "reflections" && (
          <Scroll><Reflections threads={threads} decisions={decisions} setDecisions={setDecisions} checkins={checkins} themes={themes} visits={visits} userEmail={userEmail!} initialWorkingGenius={initialData?.workingGenius} /></Scroll>
        )}
        {persona === "coach" && (
          <Scroll>
            {coachTeam
              ? <FounderCard team={coachTeam} onBack={() => setCoachTeam(null)} liveDecisions={decisions} liveCheckins={checkins} />
              : <Cohort onPick={setCoachTeam} liveThemes={themes} liveCheckins={checkins} />}
          </Scroll>
        )}
      </main>
    </div>
  );
}
