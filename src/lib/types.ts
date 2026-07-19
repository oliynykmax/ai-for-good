/* ============================================================
   Shared domain types.

   Single source of truth for the shapes that cross the
   client / persistence / API boundary. Import from here
   instead of re-declaring per module (which had already
   started to drift — e.g. two different `Thread` types).
   ============================================================ */

export type Msg = { role: "user" | "assistant"; content: string };

export type Personality = "none" | "paul" | "marten";

export type StateKey = "panic" | "thinking" | "venting";

export type Door = "reversible" | "one-way";

export type Thread = {
  id: string;
  title: string;
  theme: string;
  state: StateKey;
  lastAt: string;
  messages: Msg[];
  personality?: Personality;
  kind?: "checkin";
};

export type Decision = {
  id: string;
  summary: string;
  door: Door;
  status: "open" | "closed";
  at: string;
  theme: string;
  threadId?: string;
  outcome?: string;
};

export type Checkin = {
  id: string;
  refDecisionId: string | null;
  theme?: string;
  prompt: string;
  suggestions?: string[];
  questions?: Array<{ text: string; suggestions?: string[] }>;
  mood?: number;
};

export type WorkingGenius = {
  primary: string;
  counts: Record<string, number>;
  completedAt: string;
};

export type UserData = {
  threads: Thread[];
  decisions: Decision[];
  checkins: Checkin[];
  visits: number;
  workingGenius?: WorkingGenius;
};
