import React, { useState, useRef, useEffect, useMemo } from "react";
import type { Msg, StateKey, Personality, Thread, Door } from "../../lib/types";
import { saveThread, bumpVisits } from "../../lib/persistence";
import { callClaude } from "../../lib/founder-os-api";
import { useTimeContext, type TimeCtx } from "../../lib/time-context";
import { C, STATES, PERSONALITIES, formatMarkdown, markdownStyles, titleFrom } from "./shared";
import type { ActiveTarget } from "./shared";

type ChatProps = {
  active: ActiveTarget;
  threads: Thread[];
  setThreads: React.Dispatch<React.SetStateAction<Thread[]>>;
  bumpTheme: (n: string) => void;
  addDecision: (d: { summary: string; door: Door; theme: string }) => void;
  setVisits: React.Dispatch<React.SetStateAction<number>>;
  markCheckinDone: () => void;
  userEmail?: string;
};

export default function Chat({ active, threads, setThreads, bumpTheme, addDecision, setVisits, markCheckinDone, userEmail }: ChatProps) {
  const existingFromActive = active.id ? threads.find((t) => t.id === active.id) : null;
  /* createdThreadId keeps subsequent sends updating the same thread rather
     than spawning duplicates after each user reply. */
  const createdThreadId = useRef<string | null>(null);
  const existing = existingFromActive
    || (createdThreadId.current ? threads.find((t) => t.id === createdThreadId.current) : null)
    || null;
  const isCheckin = active.checkin === true || existing?.kind === "checkin";
  const isFresh = !existing;

  const [msgs, setMsgs] = useState<Msg[]>(() => existing ? existing.messages : []);
  const [input, setInput] = useState("");
  const [mode] = useState<StateKey>(existing?.state || "thinking");
  const [personality, setPersonality] = useState<Personality>("none");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ kind: "logged"; text: string } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const counted = useRef(false);
  const checkinInitiated = useRef(false);

  const accent = isCheckin ? C.blue : STATES[mode].color;
  const postureLabel = isCheckin ? "Check-in" : STATES[mode].label.split(" ")[0];

  useEffect(() => { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; }, [msgs, busy, banner]);

  const countVisit = () => {
    if (!counted.current) {
      counted.current = true;
      if (userEmail) {
        bumpVisits(userEmail).then((c) => setVisits(c)).catch(() => setVisits((v) => v + 1));
      } else {
        setVisits((v) => v + 1);
      }
    }
  };

  const ctx = useTimeContext();
  const kind = isCheckin ? "checkin" as const : undefined;

  /* Derived once from the stable userEmail — not per keystroke; the Intl
     timezone lookup in particular is the heaviest call on the render path. */
  const callCtx = useMemo(() => {
    const founderName = userEmail
      ? userEmail.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
      : undefined;
    const founderTz = typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : undefined;
    return { userEmail, founderName, founderTz };
  }, [userEmail]);

  const persistThread = (finalMsgs: Msg[], theme: string, t: string) => {
    const id = existing?.id || createdThreadId.current || ("t" + Date.now());
    if (!createdThreadId.current && !existing?.id) createdThreadId.current = id;
    const title = existing?.title
      || (isCheckin ? `Check-in · ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : titleFrom(t || finalMsgs[0]?.content || ""));
    setThreads((prev) => {
      const exists = prev.some((x) => x.id === id);
      const base = exists
        ? prev.map((x) => x.id === id ? { ...x, messages: finalMsgs, lastAt: "now" } : x)
        : [{ id, title, theme: isCheckin ? "Check-in" : (theme || "—"), state: mode, lastAt: "now", messages: finalMsgs, personality, ...(isCheckin ? { kind: "checkin" as const } : {}) }, ...prev];
      if (userEmail) {
        const saved = base.find((x) => x.id === id);
        if (saved) saveThread(userEmail, saved).catch(() => {});
      }
      return base;
    });
  };

  /* Auto-fire opener when entering a fresh check-in chat */
  useEffect(() => {
    if (!isCheckin || checkinInitiated.current || msgs.length > 0 || busy) return;
    checkinInitiated.current = true;
    (async () => {
      setBusy(true);
      setMsgs([{ role: "assistant", content: "…" }]);
      try {
        const initiator: Msg[] = [{ role: "user", content: "Begin today's check-in." }];
        const r = await callClaude(mode, initiator, (full) => {
          setMsgs([{ role: "assistant", content: full }]);
        }, personality, "checkin", callCtx);
        const opener: Msg = { role: "assistant", content: r.voice || "Hey. What's been on top of your mind today?" };
        setMsgs([opener]);
        persistThread([opener], r.theme, "");
      } catch {
        setMsgs([{ role: "assistant", content: "Hey. Let's do today's check-in. What's been on top of your mind today?" }]);
      }
      setBusy(false);
    })();
    // Run-once opener guarded by checkinInitiated.current; intentionally not
    // depending on the unstable persistThread/callCtx to avoid re-firing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCheckin, msgs.length, busy, personality, mode]);

  const send = async (text?: string) => {
    const t = (text ?? input).trim();
    if (!t || busy) return;
    countVisit();
    const nextMsgs: Msg[] = [...msgs, { role: "user", content: t }];
    setInput("");
    setMsgs(nextMsgs); setBusy(true);

    const streamingMsgs = [...nextMsgs, { role: "assistant" as const, content: "…" }];
    setMsgs(streamingMsgs);
    try {
      const r = await callClaude(mode, nextMsgs, (full) => {
        setMsgs((prev) => prev.map((m, i) => i === prev.length - 1 ? { role: "assistant" as const, content: full } : m));
      }, personality, kind, callCtx);

      setMsgs((prev) => prev.map((m, i) => i === prev.length - 1 ? { role: "assistant" as const, content: r.voice } : m));

      if (r.theme) bumpTheme(r.theme);

      if (!isCheckin && r.decision && r.decision.present) {
        addDecision({ summary: r.decision.summary, door: r.decision.door, theme: r.theme });
        setBanner({ kind: "logged", text: `Logged to your decision journal · ${r.decision.door} door` });
      }

      const finalMsgs: Msg[] = [...nextMsgs, { role: "assistant", content: r.voice }];
      persistThread(finalMsgs, r.theme, t);

      /* Mark today's check-in done after the agent responds to the 3rd user reply. */
      if (isCheckin) {
        const userReplyCount = nextMsgs.filter((m) => m.role === "user").length;
        if (userReplyCount >= 3) markCheckinDone();
      }
    } catch {
      setMsgs((prev) => prev.map((m, i) => i === prev.length - 1
        ? { role: "assistant" as const, content: "Founder OS could not reach OpenClaw. Check the OpenClaw gateway and environment variables, then try again." }
        : m));
    }
    setBusy(false);
  };

  return (
    <>
      <style>{markdownStyles}</style>
      {/* context strip: italic serif line */}
      <div style={{ flexShrink: 0, padding: "14px 24px 14px var(--col-pad-left, 24px)", borderBottom: `1px solid ${C.line}` }}>
        <p style={{ margin: 0, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 14.5, lineHeight: 1.5, color: C.sub, fontVariationSettings: '"opsz" 22' }}>
          {ctx.clock ? `It's ${ctx.clock}. ` : ""}{ctx.line}
        </p>
      </div>

      <div ref={scroller} style={{ flex: 1, overflowY: "auto" }}>
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "26px 24px 10px" }}>
          {isFresh && msgs.length === 0 && !isCheckin ? (
            <EmptyState ctx={ctx} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {msgs.map((m, i) => m.role === "assistant" ? (
                <div key={i} style={{ alignSelf: "flex-start", maxWidth: "40rem" }}>
                  <p style={{ margin: "0 0 8px", display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 700, letterSpacing: 1.8, textTransform: "uppercase", color: C.sub }}>
                    <span style={{ width: 7, height: 7, borderRadius: 9, background: accent, flexShrink: 0 }} />
                    {postureLabel}{ctx.clock ? ` · ${ctx.clock}` : ""}
                  </p>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, lineHeight: 1.55, color: C.ink, fontVariationSettings: '"opsz" 22' }} dangerouslySetInnerHTML={{ __html: formatMarkdown(m.content) }} />
                </div>
              ) : (
                <div key={i} style={{ alignSelf: "flex-end", maxWidth: "32rem", background: C.bubble, borderRadius: "14px 14px 4px 14px", padding: "10px 14px", fontSize: 15, lineHeight: 1.55, color: C.ink }}>{m.content}</div>
              ))}
              {busy && (
                <div style={{ alignSelf: "flex-start", padding: "6px 4px" }} aria-label="Buddy is thinking">
                  <span className="pulse-dot" style={{ display: "inline-block", width: 9, height: 9, borderRadius: 9, background: C.blue }} />
                </div>
              )}
              {banner && (
                <div className="rise" style={{ alignSelf: "flex-start", background: C.card, border: "1px solid var(--line-strong)", borderRadius: 12, padding: "11px 15px", fontSize: 13.5, display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: C.yellow, fontWeight: 800 }}>+</span>
                  {banner.text}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* composer */}
      <div style={{ flexShrink: 0, borderTop: `1px solid ${C.line}`, background: C.bg }}>
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "12px 24px 18px" }}>
          {msgs.length === 0 && !isCheckin && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
              {(Object.entries(PERSONALITIES) as [Personality, typeof PERSONALITIES[Personality]][]).map(([k, s]) => {
                const on = personality === k;
                return (
                  <button key={k} type="button" onClick={() => setPersonality(k)} title={s.desc} style={{ display: "inline-flex", alignItems: "center", gap: 7, minHeight: 44, border: `1px solid ${on ? "transparent" : C.line}`, background: on ? s.color : "transparent", color: on ? C.black : C.sub, borderRadius: 999, padding: "8px 14px", fontSize: 13, fontWeight: on ? 700 : 600, cursor: "pointer" }}>
                    <span style={{ width: 7, height: 7, borderRadius: 9, background: on ? C.black : s.color }} />{s.label}
                  </button>
                );
              })}
            </div>
          )}
          <div className="composer-box" style={{ display: "flex", gap: 10, alignItems: "flex-end", background: C.card, border: "1px solid var(--line-strong)", borderRadius: 12, padding: "10px 10px 10px 14px", transition: "border-color .15s ease" }}>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} rows={1}
              placeholder={mode === "panic" ? "Say it plainly. One thing at a time." : mode === "venting" ? "Let it out, nobody's grading this." : "What are you turning over?"}
              style={{ flex: 1, background: "transparent", border: "none", padding: "6px 2px", color: C.ink, fontSize: 16, lineHeight: 1.5, resize: "none", fontFamily: "inherit", maxHeight: 160, outline: "none" }} />
            <button
              type="button"
              onClick={() => send()}
              disabled={busy || !input.trim()}
              aria-label="Send message"
              title="Send message"
              className="send-button"
            >
              <span aria-hidden="true">↑</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function EmptyState({ ctx }: { ctx: TimeCtx }) {
  return (
    <div className="rise" style={{ paddingTop: 30 }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 38, letterSpacing: "-0.025em", lineHeight: 1.04, margin: "0 0 8px", color: C.ink, fontVariationSettings: '"opsz" 50' }}>{ctx.greeting}</h1>
      <p style={{ color: C.sub, fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 15.5, margin: "0 0 32px", fontVariationSettings: '"opsz" 22' }}>Say what's going on.</p>
    </div>
  );
}
