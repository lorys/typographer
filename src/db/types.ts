import type { ObjectId } from "mongodb";
import type { LlmProvider } from "../config/llmConfig.js";

export type ArticleStyle = "scientific" | "personal" | "critic";

export interface WeeklySchedule {
  /** 0 = Sunday ... 6 = Saturday */
  days: number[];
  /** 0-23, in the container's TZ */
  hour: number;
}

export interface Profile {
  _id?: ObjectId;
  name: string;
  subject: string;
  webhookUrl: string;
  webhookSecret: string;
  withImages: boolean;
  schedule: WeeklySchedule;
  alertEmail?: string;
  style: ArticleStyle;
  /** Last schedule slot already handled, e.g. "2026-12-21T09". */
  lastRunSlot?: string;
  createdAt: Date;
}

export type ArticleStatus = "drafting" | "scheduled" | "publishing" | "published" | "failed" | "cancelled";

export type AgentName = "editor-in-chief" | "writer" | "copy-editor";

export interface ConversationEntry {
  agent: AgentName;
  content: string;
}

export interface ArticleImage {
  base64: string;
  mimeType: string;
  alt: string;
}

export interface Article {
  _id?: ObjectId;
  profileId: ObjectId;
  profileName: string;
  status: ArticleStatus;
  style: ArticleStyle;
  topic?: string;
  title?: string;
  slug?: string;
  summary?: string;
  tags?: string[];
  markdown?: string;
  html?: string;
  image?: ArticleImage | null;
  approvedByCopyEditor?: boolean;
  conversation: ConversationEntry[];
  publishAt?: Date;
  nextAttemptAt?: Date;
  attempts: number;
  lastError?: string;
  createdAt: Date;
  publishedAt?: Date;
}

export interface SettingsDocument {
  _id: string;
  anthropicKey?: string;
  openaiKey?: string;
  provider?: LlmProvider;
  localUrl?: string;
  localModel?: string;
}
