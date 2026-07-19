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

Required for real AI replies:

```sh
OPENCLAW_URL=http://135.181.71.10:18789/v1/chat/completions
OPENCLAW_TOKEN=<openclaw-gateway-token>
```

Optional founder-specific routing:

```sh
OPENCLAW_URL_FOUNDER2=http://<founder2-openclaw-ip>:18789/v1/chat/completions
```

Optional persistence location:

```sh
DB_PATH=./data/sprint-buddy.db
```

The browser app does not silently fall back to canned AI replies. If OpenClaw is unavailable, chat shows an error so the demo does not accidentally pretend the live advisor is working.

### Advisor RAG / embeddings

Advisor grounding (Mårten, Paul Graham) is handled by **OpenClaw memory** on the
gateway VM, not the app. Corpus files under `docs/advisors/` are synced into
OpenClaw's `memory/` and indexed with an embeddings provider configured via
`agents.defaults.memorySearch` in `openclaw.json`. The embeddings endpoint is any
OpenAI-compatible `/v1/` API, set through the infra variables `embeddings_base_url`,
`embeddings_model`, and `embeddings_api_key` (see `infra/terraform.tfvars.example`).
DeepSeek (the chat model) has no embeddings API, so a separate embeddings key is
required. A failed `openclaw memory index` now logs a warning instead of being
silently ignored.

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
