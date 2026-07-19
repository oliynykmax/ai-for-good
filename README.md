# Sprint Buddy — AI-for-Good Hackathon

**Track:** Founder OS — Aalto Founder Sprint
**Prize:** €1,000
**Duration:** 48 hours

An AI companion for Aalto Founder Sprint participants — a coach in their pocket available 24/7 throughout their 15-week journey. First advisor: Mårten Mickos (Head of Aalto Founder School, ex-CEO MySQL & HackerOne).

## Authentication

Auth is handled by [Better Auth](https://better-auth.com): email/password (hashed),
optional Google OAuth, and server-side sessions in an `httpOnly` cookie (no tokens
in JavaScript). It uses `bun:sqlite` and stores its own `user`/`session`/`account`/
`verification` tables in the same database; a mirror row in the app `users` table
(keyed by email) is kept in sync via a create hook so app-data FKs work.

Run the schema migration after deploy or any auth config change:

```sh
DB_PATH=/opt/sprint-buddy-data/sprint-buddy.db bun run auth:migrate
```

- **Founders** self-register (Create an account). A cohort **invite code is
  required**: set `SIGNUP_INVITE_CODE` to the 6-character cohort code. Signup fails
  closed if it is unset. The same gate applies to new Google accounts; existing
  users sign in with one click.
- **Google OAuth** appears automatically when `GOOGLE_CLIENT_ID` and
  `GOOGLE_CLIENT_SECRET` are set. Authorized redirect URI:
  `<origin>/api/auth/callback/google`.
- **Organizers** are provisioned by an admin (they cannot self-register):

  ```sh
  DB_PATH=/opt/sprint-buddy-data/sprint-buddy.db SIGNUP_INVITE_CODE=ABC123 \
    bun scripts/create-user.ts coach@example.com "Lead Coach" organizer
  ```

  Omit the password argument to have a strong one generated and printed once.

## Environment

### Chat backend (Hermes primary + workspace fallback)

The app calls an OpenAI-compatible `/v1/chat/completions` gateway and fails over
from a **primary** to a **fallback** (`src/lib/chat-provider.ts`). The migration
target is **Hermes** as primary with the **founder-workspace** gateway as backup:

```sh
CHAT_PRIMARY_URL=http://<hermes-host>:8642/v1/chat/completions
CHAT_PRIMARY_TOKEN=<hermes API_SERVER_KEY>
CHAT_PRIMARY_MODEL=hermes-agent

CHAT_FALLBACK_URL=http://<workspace-host>:3000/v1/chat/completions
CHAT_FALLBACK_TOKEN=<workspace GATEWAY_TOKEN>
```

If `CHAT_PRIMARY_*` are unset, the legacy `OPENCLAW_URL`/`OPENCLAW_TOKEN` are used
as the primary (back-compat). Deploy Hermes with `infra/hermes/` (see its README).

Optional persistence location:

```sh
DB_PATH=./data/sprint-buddy.db
```

The browser app does not silently fall back to canned AI replies. If every
configured backend is unavailable, chat shows an error rather than faking a reply.

### Advisor RAG / embeddings

Advisor grounding (Mårten, Paul Graham) is handled by the agent gateway's memory,
not the app. On Hermes this is the **Hindsight** memory plugin (local embeddings,
no external key). Wiring Hindsight is still a follow-up — see
`infra/hermes/README.md` (Status / TODO). The legacy OpenClaw memory approach is
documented in the deprecated `infra/` scripts.

## Project Structure

```
docs/
├── track/          — Hackathon challenge, judging criteria, schedule
├── advisors/       — Processed advisor memory materials
├── program/        — Aalto Founder Sprint S26 program structure
└── design/         — Architecture & UX design docs
data/               — Data files
src/                — Sprint Buddy source code
agents/             — AI agent configuration
```

## Building Sprint Buddy

1. **Mårten advisor** — RAG-powered conversational AI from his materials
2. **Daily check-ins** — 2-3 reflective questions, pattern detection over time
3. **Founder profiling** (stretch) — Working Genius assessment
4. **Organizer signal** (stretch) — Weekly attention-need flags, human-in-the-loop

### Key constraint
Privacy-first. If founders feel monitored, they perform instead of reflect.

## Demo Boundaries

- Organizer cohort rows are seeded demo data, with the live founder row partially driven by founder theme activity.
- The decision journal is real local persistence: decision-like founder messages are detected in chat and saved to SQLite.
- Production auth, aggregate-only organizer APIs, and database backups are still future work.
