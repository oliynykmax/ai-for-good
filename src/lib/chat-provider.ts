// Chat backend abstraction: an ordered list of OpenAI-compatible
// /v1/chat/completions gateways. Primary is Hermes; an optional fallback
// (e.g. the founder-workspace gateway) is tried if the primary is unreachable
// or errors before streaming starts. Both speak the same wire format, so the
// app doesn't care which one answers.

export type Backend = {
  name: string;
  url: string;
  token: string;
  model: string;
};

/** Ordered backends from env. Falls back to legacy OPENCLAW_* for the primary. */
export function getBackends(): Backend[] {
  const backends: Backend[] = [];

  const primaryUrl = process.env.CHAT_PRIMARY_URL || process.env.OPENCLAW_URL;
  const primaryToken = process.env.CHAT_PRIMARY_TOKEN || process.env.OPENCLAW_TOKEN;
  if (primaryUrl && primaryToken) {
    backends.push({
      name: "primary",
      url: primaryUrl,
      token: primaryToken,
      model: process.env.CHAT_PRIMARY_MODEL || "hermes-agent",
    });
  }

  const fallbackUrl = process.env.CHAT_FALLBACK_URL;
  const fallbackToken = process.env.CHAT_FALLBACK_TOKEN;
  if (fallbackUrl && fallbackToken) {
    backends.push({
      name: "fallback",
      url: fallbackUrl,
      token: fallbackToken,
      model: process.env.CHAT_FALLBACK_MODEL || "hermes-agent",
    });
  }

  return backends;
}

type ChatResult =
  | { ok: true; response: Response; backend: Backend }
  | { ok: false; status: number; detail: string };

function post(backend: Backend, payload: unknown): Promise<Response> {
  return fetch(backend.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${backend.token}`,
    },
    body: JSON.stringify(payload),
  });
}

/**
 * Try each backend in order. Returns the first successful (response.ok) result
 * with its body intact for streaming/JSON. Falls over to the next backend on a
 * network error or a non-ok status. Per-backend, retries once without the
 * `reasoning*` fields if the gateway rejects them with a 400.
 */
export async function callChat(basePayload: Record<string, unknown>): Promise<ChatResult> {
  const backends = getBackends();
  if (backends.length === 0) {
    return { ok: false, status: 500, detail: "no chat backend configured (set CHAT_PRIMARY_URL/CHAT_PRIMARY_TOKEN)" };
  }

  let last: { status: number; detail: string } = { status: 502, detail: "no backend responded" };

  for (const backend of backends) {
    const payload = { ...basePayload, model: backend.model };
    try {
      let response = await post(backend, payload);

      if (!response.ok) {
        const err = await response.text();
        // Some gateways reject the OpenClaw-style reasoning fields; retry once.
        if (response.status === 400 && /reasoning/i.test(err)) {
          const { reasoning, reasoning_effort, ...clean } = payload;
          response = await post(backend, clean);
        } else {
          last = { status: response.status, detail: `${backend.name}: ${err}` };
          continue; // try next backend
        }
      }

      if (!response.ok) {
        last = { status: response.status, detail: `${backend.name}: ${await response.text()}` };
        continue;
      }

      return { ok: true, response, backend };
    } catch (err) {
      last = { status: 502, detail: `${backend.name}: ${err instanceof Error ? err.message : "request failed"}` };
      continue; // network error -> try next backend
    }
  }

  return { ok: false, status: last.status, detail: last.detail };
}
