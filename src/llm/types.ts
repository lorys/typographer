export type LlmProvider = "anthropic" | "openai";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TextRequest {
  system: string;
  messages: ChatMessage[];
  maxTokens?: number;
}

export interface TextGenerator {
  generateText(request: TextRequest): Promise<string>;
}
