import type { ArticleStyle } from "../db/types.js";

export const STYLE_DESCRIPTIONS: Record<ArticleStyle, string> = {
  scientific: "Based on facts, with conclusions and a smart approach to the subject.",
  personal: "Shares an experience, a story.",
  critic: "Says bluntly what it thinks of a subject, with cold arguments.",
};
