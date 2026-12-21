import OpenAI from "openai";
import { env } from "../config/env.js";

export interface GeneratedImage {
  base64: string;
  mimeType: string;
}

/** Generates a single cover image with OpenAI (the only provider here offering image generation). */
export async function generateImage(apiKey: string, prompt: string): Promise<GeneratedImage> {
  const client = new OpenAI({ apiKey });
  const response = await client.images.generate({
    model: env.openaiImageModel(),
    prompt,
    size: "1536x1024",
    output_format: "webp",
    output_compression: 80,
    n: 1,
  });
  const base64 = response.data?.[0]?.b64_json;
  if (!base64) throw new Error("Image generation returned no image data.");
  return { base64, mimeType: "image/webp" };
}
