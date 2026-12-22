import { createBrief, createMetadata, type ArticleMetadata, type Brief } from "../agents/editorInChief.js";
import { proofread, reviewDraft } from "../agents/copyEditor.js";
import { reviseDraft, writeDraft } from "../agents/writer.js";
import type { ConversationEntry, Profile } from "../db/types.js";
import type { AgentGenerators } from "../llm/createAgentGenerators.js";
import { logger } from "../utils/logger.js";

const MAX_REVIEW_ROUNDS = 3;

export interface EditorialResult {
  brief: Brief;
  markdown: string;
  metadata: ArticleMetadata;
  approvedByCopyEditor: boolean;
  conversation: ConversationEntry[];
}

/**
 * Editor-in-chief sets the brief, writer drafts, copy editor reviews until approval (or max rounds).
 * `editorial` plays the editor-in-chief and the copy editor; `writing` plays the writer.
 */
export async function runEditorialMeeting(
  { editorial, writing }: AgentGenerators,
  profile: Profile,
  recentTitles: string[],
): Promise<EditorialResult> {
  const conversation: ConversationEntry[] = [];
  const log = (entry: ConversationEntry) => {
    conversation.push(entry);
    logger.info(`[${profile.name}] ${entry.agent} spoke (${entry.content.length} chars)`);
  };

  const brief = await createBrief(editorial, profile, recentTitles);
  log({ agent: "editor-in-chief", content: JSON.stringify(brief, null, 2) });

  let draft = await writeDraft(writing, profile, brief);
  log({ agent: "writer", content: draft });

  let approved = false;
  for (let round = 1; round <= MAX_REVIEW_ROUNDS; round++) {
    const review = await reviewDraft(editorial, profile, draft);
    log({ agent: "copy-editor", content: JSON.stringify(review, null, 2) });
    if (review.approved) {
      approved = true;
      break;
    }
    if (round === MAX_REVIEW_ROUNDS) break;
    draft = await reviseDraft(writing, profile, brief, draft, review.feedback);
    log({ agent: "writer", content: draft });
  }

  const markdown = await proofread(editorial, profile, draft);
  log({ agent: "copy-editor", content: markdown });

  const metadata = await createMetadata(editorial, profile, markdown);
  log({ agent: "editor-in-chief", content: JSON.stringify(metadata, null, 2) });

  return { brief, markdown, metadata, approvedByCopyEditor: approved, conversation };
}
