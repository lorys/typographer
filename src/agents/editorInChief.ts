import { z } from "zod";
import type { Profile } from "../db/types.js";
import { generateJson } from "../llm/generateJson.js";
import type { TextGenerator } from "../llm/types.js";
import { styleGuide } from "./styleGuide.js";

const briefSchema = z.object({
  topic: z.string().min(1),
  angle: z.string().min(1),
  outline: z.array(z.string()).min(1),
  keyPoints: z.array(z.string()),
});
export type Brief = z.infer<typeof briefSchema>;

const metadataSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  tags: z.array(z.string()).max(8),
  imagePrompt: z.string().min(1),
  imageAlt: z.string().min(1),
});
export type ArticleMetadata = z.infer<typeof metadataSchema>;

function systemPrompt(profile: Profile): string {
  return [
    "You are the editor-in-chief of a publication. You set the topic and the editorial direction.",
    `Publication subject and goals:\n${profile.subject}`,
    `House style: ${styleGuide(profile.style)}`,
  ].join("\n\n");
}

export function createBrief(generator: TextGenerator, profile: Profile, recentTitles: string[]): Promise<Brief> {
  const recent = recentTitles.length ? recentTitles.map((title) => `- ${title}`).join("\n") : "(none yet)";
  return generateJson(
    generator,
    systemPrompt(profile),
    [
      {
        role: "user",
        content:
          `Recently published articles (pick something clearly different):\n${recent}\n\n` +
          "Choose the next article. Return JSON: " +
          '{"topic": string, "angle": string, "outline": string[], "keyPoints": string[]}',
      },
    ],
    briefSchema,
  );
}

export function createMetadata(generator: TextGenerator, profile: Profile, markdown: string): Promise<ArticleMetadata> {
  return generateJson(
    generator,
    systemPrompt(profile),
    [
      {
        role: "user",
        content:
          `Here is the final article:\n\n${markdown}\n\n` +
          "Prepare its publication. Return JSON: " +
          '{"title": string, "summary": string (2-3 sentences), "tags": string[] (max 8), ' +
          '"imagePrompt": string (a cover illustration prompt, no text in the image), "imageAlt": string}',
      },
    ],
    metadataSchema,
  );
}
