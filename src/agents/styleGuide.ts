import type { ArticleStyle } from "../db/types.js";

const STYLE_GUIDES: Record<ArticleStyle, string> = {
  scientific:
    "SCIENTIFIC style: rely on verifiable facts and well-known research, reason step by step, " +
    "stay nuanced and precise, and end with clear, well-argued conclusions. Never invent statistics or sources.",
  personal:
    "PERSONAL style: tell an experience or a story in the first person, warm and sincere, " +
    "with concrete details and a lesson the reader can take away.",
  critic:
    "CRITIC style: state a frank, abrupt opinion on the subject and defend it with cold, sharp arguments. " +
    "No hedging, no flattery, but stay fair and factual.",
};

export function styleGuide(style: ArticleStyle): string {
  return STYLE_GUIDES[style];
}
