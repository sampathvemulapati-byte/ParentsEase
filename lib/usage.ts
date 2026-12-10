import type { AiUsage, Audit } from "./types";

// Claude API list prices, USD per million tokens (platform.claude.com/docs/en/about-claude/pricing, Dec 2026).
// Override with AI_PRICE_INPUT / AI_PRICE_OUTPUT in Vercel if the model or prices change.
const PRICES: Record<string, [number, number]> = {
  "claude-sonnet-5-5": [2, 10],
  "claude-sonnet-5": [2, 10],
  "claude-opus-5-5": [4, 20],
  "claude-haiku-5-5": [0.1, 0.5],
};

export function pricePerMTok(model: string): [number, number] {
  const i = Number(process.env.AI_PRICE_INPUT);
  const o = Number(process.env.AI_PRICE_OUTPUT);
  if (i > 0 && o > 0) return [i, o];
  return PRICES[model] || [2, 10];
}

export const usdToInr = () => Number(process.env.USD_INR) > 0 ? Number(process.env.USD_INR) : 88;

export interface CallUsage { model: string; input: number; output: number }

export function addUsage(a: Audit, u: CallUsage | undefined | null) {
  if (!u) return;
  const [pi, po] = pricePerMTok(u.model);
  const cur: AiUsage = a.aiUsage || { calls: 0, inputTokens: 0, outputTokens: 0, usd: 0, lastAt: "" };
  a.aiUsage = {
    calls: cur.calls + 1,
    inputTokens: cur.inputTokens + u.input,
    outputTokens: cur.outputTokens + u.output,
    usd: Math.round((cur.usd + (u.input * pi + u.output * po) / 1e6) * 10000) / 10000,
    lastAt: new Date().toISOString(),
  };
}
