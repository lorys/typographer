import { createBrief, createMetadata, type ArticleMetadata, type Brief } from "../agents/editorInChief.js";
import { proofread, reviewDraft } from "../agents/copyEditor.js";
import { reviseDraft, writeDraft } from "../agents/writer.js";
import type { ConversationEntry, Profile } from "../db/types.js";
import type { TextGenerator } from "../llm/types.js";
import { logger } from "../utils/logger.js";

const MAX_REVIEW_ROUNDS = 3;

export interface EditorialResult {
  brief: Brief;
  markdown: string;
  metadata: ArticleMetadata;
  approvedByCopyEditor: boolean;
  conversation: ConversationEntry[];
}

/** Editor-in-chief sets the brief, writer drafts, copy editor reviews until approval (or max rounds). */
export async function runEditorialMeeting(
  generator: TextGenerator,
  profile: Profile,
  recentTitles: string[],
): Promise<EditorialResult> {
  const conversation: ConversationEntry[] = [];
  const log = (entry: ConversationEntry) => {
    conversation.push(entry);
    logger.info(`[${profile.name}] ${entry.agent} spoke (${entry.content.length} chars)`);
  };

  const brief = await createBrief(generator, profile, recentTitles);
  log({ agent: "editor-in-chief", content: JSON.stringify(brief, null, 2) });

  let draft = await writeDraft(generator, profile, brief);
  log({ agent: "writer", content: draft });

  let approved = false;
  for (let round = 1; round <= MAX_REVIEW_ROUNDS; round++) {
    const review = await reviewDraft(generator, profile, draft);
    log({ agent: "copy-editor", content: JSON.stringify(review, null, 2) });
    if (review.approved) {
      approved = true;
      break;
    }
    if (round === MAX_REVIEW_ROUNDS) break;
    draft = await reviseDraft(generator, profile, brief, draft, review.feedback);
    log({ agent: "writer", content: draft });
  }

  const markdown = await proofread(generator, profile, draft);
  log({ agent: "copy-editor", content: markdown });

  const metadata = await createMetadata(generator, profile, markdown);
  log({ agent: "editor-in-chief", content: JSON.stringify(metadata, null, 2) });

  return { brief, markdown, metadata, approvedByCopyEditor: approved, conversation };
}
