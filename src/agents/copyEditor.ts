import { z } from "zod";
import type { Profile } from "../db/types.js";
import { generateJson } from "../llm/generateJson.js";
import type { TextGenerator } from "../llm/types.js";
import { styleGuide } from "./styleGuide.js";

const reviewSchema = z.object({
  approved: z.boolean(),
  feedback: z.string(),
});
export type Review = z.infer<typeof reviewSchema>;

function systemPrompt(profile: Profile): string {
  return [
    "You are a demanding copy editor. You proofread the writer's work and make sure it follows the house style.",
    `Publication subject and goals:\n${profile.subject}`,
    `House style: ${styleGuide(profile.style)}`,
  ].join("\n\n");
}

export function reviewDraft(generator: TextGenerator, profile: Profile, draft: string): Promise<Review> {
  return generateJson(
    generator,
    systemPrompt(profile),
    [
      {
        role: "user",
        content:
          `Review this draft:\n\n${draft}\n\n` +
          "Approve it only if structure, accuracy and style are good; minor typos will be fixed in a final pass. " +
          'Return JSON: {"approved": boolean, "feedback": string (precise, actionable changes)}',
      },
    ],
    reviewSchema,
  );
}

/** Final proofreading pass: fixes spelling, grammar and typography without changing the content. */
export function proofread(generator: TextGenerator, profile: Profile, draft: string): Promise<string> {
  return generator.generateText({
    system: systemPrompt(profile),
    messages: [
      {
        role: "user",
        content:
          `Proofread this article. Fix spelling, grammar, punctuation and typography only.\n` +
          `Reply with the corrected Markdown article only.\n\n${draft}`,
      },
    ],
  });
}
