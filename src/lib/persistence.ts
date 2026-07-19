import type {
  Msg,
  Personality,
  Thread,
  Decision,
  UserData,
  WorkingGenius,
} from "./types";

export type { Msg, Personality, Thread, Decision, Checkin, UserData, WorkingGenius } from "./types";

async function post(body: Record<string, unknown>) {
  const res = await fetch("/api/persistence", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Persistence error ${res.status}`);
  return res.json() as Promise<Record<string, unknown>>;
}

async function get(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`/api/persistence?${qs}`);
  if (!res.ok) throw new Error(`Persistence fetch error ${res.status}`);
  return res.json() as Promise<Record<string, unknown>>;
}

export async function loadUserData(userEmail: string): Promise<UserData> {
  const [tData, dData, cData, vData, wgData] = await Promise.all([
    get({ resource: "threads", user: userEmail }),
    get({ resource: "decisions", user: userEmail }),
    get({ resource: "checkins", user: userEmail }),
    get({ resource: "visits", user: userEmail }),
    get({ resource: "working-genius", user: userEmail }),
  ]);

  const rawThreads = (tData.threads || []) as Array<{
    id: string; title: string; theme: string; state: string;
    last_at: string; personality: string; messages: Msg[];
  }>;

  const rawDecisions = (dData.decisions || []) as Array<{
    id: string; summary: string; door: string; status: string;
    theme: string; outcome: string | null; at: string; thread_id: string | null;
  }>;

  const rawCheckins = (cData.checkins || []) as Array<{
    id: string; ref_decision_id: string | null; theme: string | null;
    prompt: string; mood: number | null;
  }>;

  return {
    threads: rawThreads.map((t) => ({
      id: t.id,
      title: t.title,
      theme: t.theme,
      state: t.state as Thread["state"],
      lastAt: t.last_at,
      personality: (t.personality || "none") as Personality,
      messages: t.messages || [],
    })),
    decisions: rawDecisions.map((d) => ({
      id: d.id,
      summary: d.summary,
      door: d.door as "reversible" | "one-way",
      status: d.status as "open" | "closed",
      theme: d.theme,
      outcome: d.outcome || undefined,
      at: d.at,
      threadId: d.thread_id || undefined,
    })),
    checkins: rawCheckins.map((c) => ({
      id: c.id,
      refDecisionId: c.ref_decision_id,
      theme: c.theme || undefined,
      prompt: c.prompt,
      mood: c.mood || undefined,
    })),
    visits: (vData.visits as number) || 0,
    workingGenius: wgData.workingGenius
      ? {
        primary: (wgData.workingGenius as { primary_type: string }).primary_type,
        counts: JSON.parse((wgData.workingGenius as { counts_json: string }).counts_json),
        completedAt: (wgData.workingGenius as { completed_at: string }).completed_at,
      }
      : undefined,
  };
}

export async function initUser(email: string, name: string, role: string) {
  await post({ action: "init-user", user: `${email}|${name}|${role}` });
}

export async function saveThread(userEmail: string, thread: Thread) {
  await post({
    action: "save-thread",
    userEmail,
    thread: {
      id: thread.id,
      title: thread.title,
      theme: thread.theme,
      state: thread.state,
      lastAt: thread.lastAt,
      personality: thread.personality || "none",
      messages: thread.messages,
    },
  });
}

export async function saveDecision(userEmail: string, decision: Decision) {
  await post({
    action: "save-decision",
    userEmail,
    decision: {
      id: decision.id,
      summary: decision.summary,
      door: decision.door,
      theme: decision.theme,
      status: decision.status,
      outcome: decision.outcome,
      threadId: decision.threadId,
      at: decision.at,
    },
  });
}

export async function bumpVisits(userEmail: string): Promise<number> {
  const data = await post({ action: "increment-visits", userEmail });
  return (data.count as number) || 0;
}

export async function saveWorkingGenius(userEmail: string, workingGenius: WorkingGenius) {
  await post({ action: "save-working-genius", userEmail, workingGenius });
}
