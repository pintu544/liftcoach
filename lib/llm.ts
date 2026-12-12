// One OpenAI-compatible LLM client, provider chosen by env.
// Nebius primary, FastRouter fallback retry, Gemini in development.
// Server-only.

interface Provider {
  name: string;
  baseUrl: string;
  apiKey: string | undefined;
  model: string;
}

function providers(): Provider[] {
  return [
    {
      name: "nebius",
      baseUrl: process.env.LLM_BASE_URL ?? "https://api.studio.nebius.com/v1",
      apiKey: process.env.NEBIUS_API_KEY,
      model: process.env.LLM_MODEL ?? "meta-llama/Llama-3.3-70B-Instruct",
    },
    {
      name: "fastrouter",
      baseUrl: "https://api.fastrouter.ai/api/v1",
      apiKey: process.env.FASTROUTER_API_KEY,
      model: process.env.FASTROUTER_MODEL ?? "openai/gpt-4o-mini",
    },
    {
      name: "gemini",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      apiKey: process.env.GEMINI_API_KEY,
      model: "gemini-2.5-flash-lite",
    },
  ].filter((p) => p.apiKey);
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function callProvider(p: Provider, messages: ChatMessage[]): Promise<string> {
  const res = await fetch(`${p.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${p.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: p.model, messages, temperature: 0.4 }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`${p.name} ${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${p.name} empty response`);
  return text;
}

/** Try providers in order; return null if all fail (caller falls back). */
export async function chat(messages: ChatMessage[]): Promise<string | null> {
  for (const p of providers()) {
    try {
      return await callProvider(p, messages);
    } catch {
      // fall through to next provider
    }
  }
  return null;
}
