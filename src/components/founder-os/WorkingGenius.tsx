import React, { useState, useRef } from "react";
import { saveWorkingGenius } from "../../lib/persistence";
import { C, kicker } from "./shared";

export type WorkingGeniusId = "wonder" | "invention" | "discernment" | "galvanizing" | "enablement" | "tenacity";

export type WorkingGeniusResult = {
  primary: WorkingGeniusId;
  counts: Record<WorkingGeniusId, number>;
  completedAt: string;
};

const ZERO_COUNTS: Record<WorkingGeniusId, number> = {
  wonder: 0, invention: 0, discernment: 0, galvanizing: 0, enablement: 0, tenacity: 0,
};

const TYPES: Array<{ id: WorkingGeniusId; label: string; vibe: string; color: string; accent: string; description: string }> = [
  { id: "wonder", label: "Wonder", vibe: "Curious starter", color: "rgba(247, 225, 89, 0.16)", accent: C.yellow, description: "Sees the big questions first and keeps possibility alive." },
  { id: "invention", label: "Invention", vibe: "Idea shaper", color: "rgba(253, 99, 96, 0.16)", accent: C.red, description: "Turns sparks into concepts people can build around." },
  { id: "discernment", label: "Discernment", vibe: "Signal finder", color: "rgba(70, 165, 255, 0.16)", accent: C.blue, description: "Feels what is ready and what still needs work." },
  { id: "galvanizing", label: "Galvanizing", vibe: "Momentum maker", color: "rgba(255, 255, 255, 0.1)", accent: C.white, description: "Rallies people and turns decisions into movement." },
  { id: "enablement", label: "Enablement", vibe: "Support engine", color: "rgba(124, 184, 147, 0.16)", accent: "#7CB893", description: "Removes friction and keeps the team resourced." },
  { id: "tenacity", label: "Tenacity", vibe: "Finisher", color: "rgba(255, 255, 255, 0.08)", accent: C.ink, description: "Pushes through to the last detail and ships." },
];

const QUIZ: Array<{ prompt: string; options: Array<{ id: WorkingGeniusId; label: string }> }> = [
  { prompt: "You walk into a messy situation and your brain goes to...", options: [
    { id: "wonder", label: "What is the real question here?" },
    { id: "invention", label: "What could we build differently?" },
  ] },
  { prompt: "When a team has two solid paths, you...", options: [
    { id: "discernment", label: "Sense which option is ripe and which isn't." },
    { id: "galvanizing", label: "Push for a call and move people into action." },
  ] },
  { prompt: "People tend to count on you for…", options: [
    { id: "enablement", label: "Clearing blockers and keeping them resourced." },
    { id: "tenacity", label: "Carrying it over the finish line." },
  ] },
  { prompt: "Early-stage ambiguity feels…", options: [
    { id: "wonder", label: "Energizing — it holds the real answers." },
    { id: "discernment", label: "Like a signal hunt — what matters most?" },
  ] },
  { prompt: "In a tight meeting, you're the one who…", options: [
    { id: "invention", label: "Offers the fresh frame or creative approach." },
    { id: "galvanizing", label: "Creates urgency and alignment." },
  ] },
  { prompt: "Late-stage execution feels best when…", options: [
    { id: "enablement", label: "Everyone has what they need to deliver." },
    { id: "tenacity", label: "The last 10% finally gets done." },
  ] },
];

type Props = {
  userEmail: string;
  initial?: { primary: string; counts: Record<string, number>; completedAt: string };
};

export default function WorkingGenius({ userEmail, initial }: Props) {
  const [result, setResult] = useState<WorkingGeniusResult | null>(() => initial
    ? {
      primary: (initial.primary as WorkingGeniusId) ?? "wonder",
      counts: initial.counts as Record<WorkingGeniusId, number>,
      completedAt: initial.completedAt,
    }
    : null);
  const [quizIndex, setQuizIndex] = useState(0);
  /* Tally lives in a ref: it's accumulated across answers but never rendered
     directly (only the derived result is), so it shouldn't trigger re-renders. */
  const countsRef = useRef<Record<WorkingGeniusId, number>>({ ...ZERO_COUNTS });

  const finish = (finalCounts: Record<WorkingGeniusId, number>) => {
    const primary = (Object.entries(finalCounts).sort((a, b) => b[1] - a[1])[0]?.[0] as WorkingGeniusId) ?? "wonder";
    const finished: WorkingGeniusResult = {
      primary,
      counts: finalCounts,
      completedAt: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
    };
    setResult(finished);
    if (userEmail) saveWorkingGenius(userEmail, finished).catch(() => {});
  };

  const answer = (id: WorkingGeniusId) => {
    if (result) return;
    const next = { ...countsRef.current, [id]: countsRef.current[id] + 1 };
    countsRef.current = next;
    const nextIndex = quizIndex + 1;
    if (nextIndex >= QUIZ.length) finish(next);
    else setQuizIndex(nextIndex);
  };

  const primaryType = result ? TYPES.find((t) => t.id === result.primary) : null;
  const currentQuestion = QUIZ[quizIndex];

  return (
    <div
      style={{
        marginTop: 48,
        padding: "26px 24px",
        borderRadius: 18,
        background: "linear-gradient(140deg, rgba(255,255,255,0.06), rgba(255,255,255,0.01))",
        border: `1px solid ${C.line}`,
        boxShadow: "0 18px 40px rgba(0,0,0,0.22)",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <p style={{ ...kicker, marginBottom: 6 }}>Working Genius</p>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", color: C.ink }}>
            {result ? "Your profile" : "Find your current edge"}
          </h2>
        </div>
        <span style={{ fontSize: 12.5, color: C.sub, fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
          {result ? "Saved to your reflections." : "Six quick picks. Takes 60 seconds."}
        </span>
      </div>

      {result ? (
        <div style={{ marginTop: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 0.9fr)", gap: 20, alignItems: "stretch" }}>
            <div style={{ padding: "18px 18px", borderRadius: 14, background: primaryType?.color ?? "rgba(255,255,255,0.06)", border: `1px solid ${C.line}`, minHeight: 140 }}>
              <p style={{ fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: C.faint, margin: "0 0 10px" }}>Primary genius</p>
              <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 800, color: C.ink }}>{primaryType?.label ?? "—"}</h3>
                <span style={{ color: C.sub, fontSize: 13 }}>{primaryType?.vibe}</span>
              </div>
              <p style={{ margin: "8px 0 0", color: C.sub, fontFamily: "var(--font-serif)", fontSize: 15 }}>{primaryType?.description}</p>
              <p style={{ marginTop: 12, fontSize: 12, color: C.faint }}>Completed {result.completedAt}</p>
            </div>
            <div style={{ padding: "18px 16px", borderRadius: 14, border: `1px solid ${C.line}`, background: "rgba(0,0,0,0.2)", display: "grid", gap: 10 }}>
              {TYPES.map((type) => {
                const score = result.counts[type.id];
                const width = Math.max(12, Math.min(100, score * 50));
                return (
                  <div key={type.id} style={{ display: "grid", gap: 4 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12.5, color: C.sub }}>
                      <span>{type.label}</span>
                      <span style={{ color: C.faint }}>{score}</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                      <div style={{ width: `${width}%`, height: "100%", borderRadius: 999, background: type.accent, boxShadow: `0 0 10px ${type.accent}` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: 20, display: "grid", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.faint }}>
              Question {quizIndex + 1} of {QUIZ.length}
            </span>
          </div>
          <div style={{ padding: "16px 18px", borderRadius: 14, border: `1px solid ${C.line}`, background: "rgba(255,255,255,0.03)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.02)" }}>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 600, color: C.ink }}>{currentQuestion?.prompt}</p>
          </div>
          <div style={{ display: "grid", gap: 12 }}>
            {currentQuestion?.options.map((option) => {
              const type = TYPES.find((t) => t.id === option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => answer(option.id)}
                  className="wg-quiz-option"
                  style={{ display: "grid", gap: 6, textAlign: "left", padding: "16px 18px", borderRadius: 14, border: `1px solid ${C.line}`, background: "rgba(0,0,0,0.25)", color: C.ink, cursor: "pointer", transition: "transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease" }}
                >
                  <span style={{ fontSize: 13, letterSpacing: 1.8, textTransform: "uppercase", color: C.faint }}>{type?.label}</span>
                  <span style={{ fontSize: 16, fontWeight: 600 }}>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
