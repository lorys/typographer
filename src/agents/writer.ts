import type { Profile } from "../db/types.js";
import type { TextGenerator } from "../llm/types.js";
import type { Brief } from "./editorInChief.js";
import { styleGuide } from "./styleGuide.js";

function systemPrompt(profile: Profile): string {
  return [
    "You are a professional writer. You write the article assigned by the editor-in-chief.",
    `Publication subject and goals:\n${profile.subject}`,
    `Style to apply: ${styleGuide(profile.style)}`,
    "Write in Markdown. Start with a single '# ' title line. Reply with the article only, nothing else.",
  ].join("\n\n");
}

function describeBrief(brief: Brief): string {
  return [
    `Topic: ${brief.topic}`,
    `Angle: ${brief.angle}`,
    `Outline:\n${brief.outline.map((step) => `- ${step}`).join("\n")}`,
    `Key points:\n${brief.keyPoints.map((point) => `- ${point}`).join("\n")}`,
  ].join("\n");
}

export function writeDraft(generator: TextGenerator, profile: Profile, brief: Brief): Promise<string> {
  return generator.generateText({
    system: systemPrompt(profile),
    messages: [{ role: "user", content: `Brief from the editor-in-chief:\n${describeBrief(brief)}` }],
  });
}

export function reviseDraft(
  generator: TextGenerator,
  profile: Profile,
  brief: Brief,
  draft: string,
  feedback: string,
): Promise<string> {
  return generator.generateText({
    system: systemPrompt(profile),
    messages: [
      { role: "user", content: `Brief from the editor-in-chief:\n${describeBrief(brief)}` },
      { role: "assistant", content: draft },
      { role: "user", content: `Feedback from the copy editor:\n${feedback}\n\nRewrite the full article applying it.` },
    ],
  });
}
