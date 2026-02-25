import type { AiProvider } from "@prisma/client";

export class AiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "AiError";
  }
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string; code?: number };
}

interface MistralResponse {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
}

function extractJSON(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();

  const braced = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (braced) return braced[1].trim();

  return text.trim();
}

const FETCH_TIMEOUT_MS = 30_000;
const RETRY_DELAY_MS = 1500;

function fetchWithTimeout(url: string, options: RequestInit, timeoutMs = FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timeout));
}

function isRetryable(err: unknown): boolean {
  if ((err as Error)?.name === "AbortError") return true;
  const e = err as NodeJS.ErrnoException & { cause?: NodeJS.ErrnoException };
  const code = e?.code ?? e?.cause?.code;
  return code === "ECONNRESET" || code === "ETIMEDOUT" || code === "ECONNREFUSED" || code === "ENOTFOUND";
}

async function callGemini(apiKey: string, prompt: string, retries = 2): Promise<string> {
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=" +
    encodeURIComponent(apiKey);

  const opts: RequestInit = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
    }),
  };

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchWithTimeout(url, opts);

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as GeminiResponse | null;
        throw new AiError(
          body?.error?.message ?? `Gemini API error ${res.status}`,
          res.status,
        );
      }

      const data = (await res.json()) as GeminiResponse;
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new AiError("Réponse vide de Gemini");
      return text;
    } catch (e) {
      const isLast = attempt === retries;
      if (isLast || !isRetryable(e)) throw e;
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (attempt + 1)));
    }
  }
  throw new AiError("Échec après plusieurs tentatives");
}

async function callMistral(apiKey: string, prompt: string, retries = 2): Promise<string> {
  const url = "https://api.mistral.ai/v1/chat/completions";
  const opts: RequestInit = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "mistral-small-latest",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      max_tokens: 1024,
    }),
  };

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchWithTimeout(url, opts);

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as MistralResponse | null;
        throw new AiError(
          body?.error?.message ?? `Mistral API error ${res.status}`,
          res.status,
        );
      }

      const data = (await res.json()) as MistralResponse;
      const text = data.choices?.[0]?.message?.content;
      if (!text) throw new AiError("Réponse vide de Mistral");
      return text;
    } catch (e) {
      const isLast = attempt === retries;
      if (isLast || !isRetryable(e)) throw e;
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (attempt + 1)));
    }
  }
  throw new AiError("Échec après plusieurs tentatives");
}

export async function callAI(
  provider: AiProvider,
  apiKey: string,
  prompt: string,
): Promise<string> {
  const raw =
    provider === "GEMINI"
      ? await callGemini(apiKey, prompt)
      : await callMistral(apiKey, prompt);

  return extractJSON(raw);
}
