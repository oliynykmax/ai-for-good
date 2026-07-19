import type { Msg, Personality, StateKey, Door } from "./types";

/* ---------- Lightweight local classifiers for journal metadata ---------- */
export function guessTheme(text: string): string {
  const t = (text || "").toLowerCase();
  if (/runway|cash|burn|money|months? left|out of money/.test(t)) return "Runway";
  if (/hir|recruit|\beng\b|engineer|fire|contractor|headcount/.test(t)) return "Hiring";
  if (/cofounder|co-founder|partner/.test(t)) return "Cofounder";
  if (/doubt|imposter|not good enough|can't do|cant do|failing/.test(t)) return "Self-doubt";
  if (/raise|fundrais|investor|\bvc\b|term sheet/.test(t)) return "Fundraise";
  if (/board/.test(t)) return "Runway";
  if (/growth|users|churn|sales|revenue|pipeline/.test(t)) return "Growth";
  if (/launch|ship|feature|product|roadmap/.test(t)) return "Product";
  return "Direction";
}

export type Detected =
  | { present: false }
  | { present: true; summary: string; door: Door; theme: string };

export function detectDecision(text: string, theme: string): Detected {
  const t = (text || "").toLowerCase();
  const looksLikeDecision = /should i|whether|torn|deciding|decide|do i|or wait|or not|\bvs\b|either/.test(t);
  if (!looksLikeDecision) return { present: false };
  const door = /fire|shut|quit|sell|sign|permanent|delay launch/.test(t) ? "one-way" : "reversible";
  const words = (text || "").replace(/\s+/g, " ").trim().split(" ").slice(0, 9).join(" ");
  const summary = words.charAt(0).toUpperCase() + words.slice(1);
  return { present: true, summary, door, theme };
}

export type ResponderResult = {
  voice: string;
  theme: string;
  decision?: Detected;
};

const CHECKIN_TAG_DISPLAY_RE = /\n+\[CHECKIN[\s\S]*$/;
function stripCheckinTag(s: string): string {
  return s.replace(CHECKIN_TAG_DISPLAY_RE, "").trimEnd();
}

/**
 * Call the Founder OS chat endpoint. The server owns all system-prompt text;
 * the client only passes the classified `posture`, `personality`, and `kind`.
 */
export async function callClaude(
  posture: StateKey,
  messages: Msg[],
  onChunk?: (chunk: string) => void,
  personality: Personality = "none",
  kind?: "checkin",
  ctx?: { userEmail?: string; founderName?: string; founderTz?: string },
): Promise<ResponderResult> {
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
  const theme = guessTheme(lastUser);

  try {
    const res = await fetch("/api/founder-os/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages,
        posture,
        stream: !!onChunk,
        personality,
        kind,
        userEmail: ctx?.userEmail,
        founderName: ctx?.founderName,
        founderTz: ctx?.founderTz,
      }),
    });

    if (!res.ok) throw new Error("API error");

    if (onChunk) {
      const reader = res.body?.getReader();
      if (!reader) throw new Error("No stream");
      const decoder = new TextDecoder();
      const isCheckin = kind === "checkin";
      let full = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        for (const line of text.split("\n")) {
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") continue;
          try {
            const chunk = JSON.parse(json) as { choices?: { delta?: { content?: string } }[] };
            const token = chunk.choices?.[0]?.delta?.content || "";
            if (token) {
              full += token;
              onChunk(isCheckin ? stripCheckinTag(full) : full);
            }
          } catch { /* ignore malformed chunks */ }
        }
      }
      const voice = isCheckin ? stripCheckinTag(full) : full;
      return { voice: voice || "...", theme, decision: detectDecision(lastUser, theme) };
    }

    const data = await res.json() as { content: string };
    return { voice: data.content || "", theme, decision: detectDecision(lastUser, theme) };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Founder OS chat request failed.";
    throw new Error(message);
  }
}
