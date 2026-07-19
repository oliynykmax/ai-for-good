import type { Thread, Decision } from "../../lib/types";
import type { Team, ThemeArc } from "./shared";

/* ---------- Fictional demo seed data — no real PII ---------- */
export const seedThreads: Thread[] = [];
export const seedDecisions: Decision[] = [];

export const seedThemes: ThemeArc[] = [
  { name: "Research", arc: Array(15).fill(0) },
  { name: "Team", arc: Array(15).fill(0) },
  { name: "Direction", arc: Array(15).fill(0) },
];

export const WEEKS = Array.from({ length: 15 }, (_, i) => `W${i + 1}`);

export const seedTeams: Team[] = [
  { id: "you", name: "Aino M.", company: "(your founder)", live: true, temp: [1, 1, 1, 2, 2, 2, 3, 3, 2, 2, 1, 1, 2, 2, 3], trend: "tenser", theme: "Runway", openWith: "Open with runway — it is escalating and there are open decisions she has not closed." },
  { id: "tm2", name: "Eero V.", company: "Polar Mobility", temp: [1, 1, 2, 2, 2, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1], trend: "calmer", theme: "Product", openWith: "Doing well — growth unlocked. Ask what he'd do with one more engineer." },
  { id: "tm3", name: "Sofia L.", company: "Kaiku Health", temp: [0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 2, 2, 2, 3, 3], trend: "tenser", theme: "Cofounder", openWith: "Cofounder strain rising. Worth a gentle, direct check before it hardens." },
  { id: "tm4", name: "Mikael R.", company: "Saana AI", temp: [1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], trend: "steady", theme: "Hiring", openWith: "Steady. Hiring questions — connect him with a recruiter in the network." },
  { id: "tm5", name: "Liisa K.", company: "Verso", temp: [3, 2, 2, 2, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1], trend: "calmer", theme: "Fundraise", openWith: "Came through the raise. Celebrate it, then talk about pacing the next 6 months." },
  { id: "tm6", name: "Tomi H.", company: "Nordic Loop", temp: [0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0], trend: "quiet", theme: "—", openWith: "Gone quiet again. That silence is the signal — reach out first." },
  { id: "tm7", name: "Reetta S.", company: "Marindo", temp: [1, 1, 1, 2, 2, 2, 2, 2, 1, 1, 1, 2, 2, 2, 2], trend: "steady", theme: "Growth", openWith: "Grinding on growth. Pressure-test the channel assumptions with her." },
  { id: "tm8", name: "Janne P.", company: "Hetki", temp: [2, 3, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], trend: "calmer", theme: "Self-doubt", openWith: "Confidence recovering. Reinforce what worked; name the progress out loud." },
];
