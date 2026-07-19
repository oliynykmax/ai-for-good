# Hermes deployment (primary chat backend)

Sprint Buddy has migrated its chat backend from OpenClaw to **Hermes**
(Nous Research), an MIT-licensed self-hosted agent gateway. The app is
backend-agnostic: it calls an OpenAI-compatible `/v1/chat/completions` gateway
and fails over from a **primary** to a **fallback** (see
`src/lib/chat-provider.ts`). Recommended topology:

- **Primary:** Hermes (this folder).
- **Fallback:** the `founder-workspace` gateway (separate repo) — our own
  OpenClaw-alternative, used as backup.

Both speak the same wire format, so failover is transparent.

## Why Hermes over OpenClaw

Chosen after a hands-on Podman eval: MIT license, lighter idle footprint
(~150 MB vs ~410 MB), a public prebuilt Docker image, active maintainer, and
local-embeddings memory (via Hindsight) with no external embeddings key. The
legacy OpenClaw provisioning under `infra/` is kept for reference but is
deprecated.

## Deploy (single Verda VPS)

1. Copy this folder to the VM. Set env:
   ```sh
   export HERMES_UID=$(id -u) HERMES_GID=$(id -g)
   export API_SERVER_KEY="$(openssl rand -base64 32)"   # == CHAT_PRIMARY_TOKEN in the app
   export DEEPSEEK_API_KEY="<your-deepseek-key>"
   ```
2. Bring it up:
   ```sh
   docker compose up -d
   ```
3. On first run, select the upstream model (Hermes is model-agnostic):
   ```sh
   docker exec -it hermes hermes setup
   ```
   Point it at DeepSeek (or OpenRouter/OpenAI) and pick the model.
4. Verify the OpenAI-compatible endpoint:
   ```sh
   curl -s http://localhost:8642/v1/chat/completions \
     -H "Authorization: Bearer $API_SERVER_KEY" \
     -H 'Content-Type: application/json' \
     -d '{"model":"hermes-agent","messages":[{"role":"user","content":"ping"}]}'
   ```

## Wire into the app

In the Sprint Buddy app `.env`:
```
CHAT_PRIMARY_URL=http://<hermes-host>:8642/v1/chat/completions
CHAT_PRIMARY_TOKEN=<API_SERVER_KEY>
CHAT_PRIMARY_MODEL=hermes-agent

CHAT_FALLBACK_URL=http://<workspace-host>:3000/v1/chat/completions
CHAT_FALLBACK_TOKEN=<workspace GATEWAY_TOKEN>
```

## Status / TODO (not yet validated on a live VM)

- ✅ App-side migration done and unit-tested: provider abstraction with
  primary→fallback failover (`src/lib/chat-provider.ts`).
- ⬜ **Advisor RAG (Hindsight):** the memory service is commented out in the
  compose. Finish by running `hermes memory setup hindsight` against a Hindsight
  instance so Mårten/PG grounding works. Until then Hermes answers ungrounded.
- ⬜ **Per-founder routing / Telegram / voice:** previously OpenClaw-side; not yet
  re-mapped onto Hermes.
- ⬜ Validate the whole compose + model selection on an actual Verda box.
