import { useEffect, useState } from "react";

export type TimeCtx = { clock: string; line: string; greeting: string };

const LATE_LINES = [
  "It's that hour. 67% of bad founder decisions happen after 11 PM. Be the 33%.",
  "Nothing good happens after 2 AM, said no founder who just raised a round.",
  "Your brain right now: 10% strategy, 90% imaginary arguments with investors you haven't met yet.",
  "The only decision worth making at this hour is which side of the pillow.",
  "Late-night founder brain: 'what if we pivot to AI-powered pet rocks.' Sleep on it.",
  "You're not grinding. You're tired and your calendar is empty. Same thing, worse outcomes.",
  "3 AM is when founders write their best pitch or their worst Slack message. Coin flip, every time.",
  "The VC who said 'let's circle back' is asleep. Join them.",
  "Zero venture capitalists have replied to an email sent after midnight. It's a statistical fact. 0 for 67.",
  "Everyone romanticizes the late-night grind. Nobody romanticizes the next morning's typos.",
  "Your future self tomorrow at 9 AM is begging you through time to close this tab.",
  "The hardest thing about being a founder isn't the work. It's knowing when to stop working. Now.",
  "Plot twist: the breakthrough you're chasing isn't in this 1 AM doomscroll of your own metrics.",
];

const MORNING_LINES = [
  "Morning. The one time of day your inbox hasn't disappointed you yet.",
  "Clear head, full coffee, can't lose. (Can definitely lose. But with coffee.)",
  "You have 67 problems and sleep was none of them. Congratulations.",
  "Morning founder energy: 80% optimism, 20% 'oh no the standup is in 10 minutes.'",
  "The best time to ship is morning. The second-best time is also morning. Afternoons are for emails you'll ignore.",
  "Your brain pre-meetings is a beautiful thing. Protect it like an endangered species.",
  "Daylight hours: when your business model makes sense and your competitors seem beatable. Ride it.",
  "Morning clarity is a renewable resource that depletes by 2 PM. Use it wisely.",
  "Nobody panic-calls their lawyer before 10 AM. Morning is for building.",
  "The founders who win aren't the ones who work latest. They're the ones who work earliest before the world starts demanding things.",
];

const DAY_LINES = [
  "Week 1 — Orientation & Kick-off. You'll miss this naivety later. Savor it.",
  "Your cloud bill is basically a subscription to Jeff Bezos's next yacht. Worth it? Probably.",
  "Somewhere a competitor just raised $67M to do exactly what you're doing but with more headcount. Doesn't matter. You're faster.",
  "The spreadsheet says runway is 18 months. The spreadsheet is an optimist. It also said you'd launch in Q2.",
  "Remember: every unicorn was once a startup that looked like a bad idea run by people who didn't know better. That's you. Congratulations.",
  "Founder OS tip #67: the meeting that could have been a Slack message is costing you $342 in collective salary. You're welcome.",
  "Your investors believe in you. Or at least they believe in the 67 other startups they also invested in. One of you has to work out.",
  "Running a startup is just repeatedly asking 'is this normal?' and the answer is always 'yes, and it's also fine, probably.'",
  "No thoughts, just vibes and a burning desire to disrupt enterprise procurement.",
  "Live laugh launch. (Sorry, the marketing team made me say that. I'm deleting it from my prompt next sprint.)",
  "You're not 'pivoting,' you're 'discovering product-market fit through aggressive course correction.' Same thing, better slide deck.",
  "The startup graveyard is full of people who waited until the product was 'ready.' Ship the ugly version.",
  "Your churn rate is just your customer base doing spring cleaning. (This is a lie. Fix the churn.)",
  "AI won't replace founders. But founders who use AI will replace founders who don't. So... hi.",
  "Statistically, 67% of startup advice is wrong. Including this. Especially this.",
  "A Y Combinator partner once said 'make something people want.' A founder heard 'make something' and stopped listening. Don't be that founder.",
  "Your pitch deck has 67 slides. Remove 60 of them. Nobody reads past slide 7. Nobody.",
  "The best startups are built by people who are slightly too stubborn to quit and slightly too smart to fail. You only control one of those.",
];

const GREETINGS = [
  "Let's go.", "Where to?", "What's the move?", "Talk to me.", "What are we building?",
  "You up?", "What's on your mind?", "State your business.", "Go on then.", "I'm listening.",
  "Spill it.", "What's keeping you up?", "Fresh start.", "Run it.", "Say the thing.",
  "No bad ideas. (Some bad ideas, but say them anyway.)",
];

export function useTimeContext(): TimeCtx {
  const [clock, setClock] = useState("");
  const [roll] = useState(() => Math.floor(Math.random() * 67));
  useEffect(() => {
    const f = () => setClock(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    f(); const i = setInterval(f, 10000); return () => clearInterval(i);
  }, []);
  const h = new Date().getHours();

  const lines = (h >= 23 || h < 5) ? LATE_LINES : (h < 11) ? MORNING_LINES : DAY_LINES;
  const line = lines[roll % lines.length] ?? DAY_LINES[0]!;
  const greeting = GREETINGS[roll % GREETINGS.length]!;

  return { clock, line, greeting };
}
