export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TextRequest {
  system: string;
  messages: ChatMessage[];
  maxTokens?: number;
}

/** Guards against empty or truncated model answers. */
export function assertCompleteAnswer(text: string, truncated: boolean): string {
  if (truncated) throw new Error("Model answer was cut off (max tokens reached).");
  if (!text) throw new Error("Model returned an empty answer.");
  return text;
}

export interface TextGenerator {
  generateText(request: TextRequest): Promise<string>;
}

export interface GeneratedImage {
  base64: string;
  mimeType: string;
}

export interface ImageGenerator {
  generateImage(prompt: string): Promise<GeneratedImage>;
}
