import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

/**
 * Picks the AI provider from env, using the provider's own API key directly:
 *   AI_PROVIDER=google     + GOOGLE_GENERATIVE_AI_API_KEY  (default, has a free tier)
 *   AI_PROVIDER=anthropic  + ANTHROPIC_API_KEY
 *   AI_PROVIDER=openai     + OPENAI_API_KEY
 */
export type Provider = "google" | "anthropic" | "openai";

const DEFAULTS: Record<Provider, { writer: string; triage: string; keyEnv: string }> = {
  google: {
    writer: "gemini-3.5-flash",
    triage: "gemini-3.5-flash-lite",
    keyEnv: "GOOGLE_GENERATIVE_AI_API_KEY",
  },
  anthropic: {
    writer: "claude-sonnet-5-5",
    triage: "claude-haiku-5-5",
    keyEnv: "ANTHROPIC_API_KEY",
  },
  openai: { writer: "gpt-5.5", triage: "gpt-5.5-mini", keyEnv: "OPENAI_API_KEY" },
};

export function getProvider(): Provider {
  const p = (process.env.AI_PROVIDER || "google").toLowerCase();
  if (p === "google" || p === "anthropic" || p === "openai") return p;
  throw new Error(`AI_PROVIDER "${p}" tidak dikenal. Pilih: google, anthropic, openai.`);
}

export function modelIds() {
  const provider = getProvider();
  const d = DEFAULTS[provider];
  return {
    provider,
    writer: process.env.AI_MODEL || d.writer,
    triage: process.env.AI_TRIAGE_MODEL || process.env.AI_MODEL || d.triage,
  };
}

function build(provider: Provider, id: string): LanguageModel {
  const key = process.env[DEFAULTS[provider].keyEnv];
  if (!key) throw new Error(`${DEFAULTS[provider].keyEnv} belum diisi di pengaturan server.`);
  switch (provider) {
    case "google":
      return createGoogleGenerativeAI({ apiKey: key })(id);
    case "anthropic":
      return createAnthropic({ apiKey: key })(id);
    case "openai":
      return createOpenAI({ apiKey: key })(id);
  }
}

export const writerModel = () => {
  const m = modelIds();
  return build(m.provider, m.writer);
};

export const triageModel = () => {
  const m = modelIds();
  return build(m.provider, m.triage);
};

/** Label stored on each article, e.g. "google/gemini-3.5-flash". */
export const writerLabel = () => {
  const m = modelIds();
  return `${m.provider}/${m.writer}`;
};
