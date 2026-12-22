import OpenAI from "openai";
import { env } from "../config/env.js";
import type { ImageGenerator } from "./types.js";

/** Generates cover images with OpenAI. */
export function createOpenAiImageGenerator(apiKey: string): ImageGenerator {
  const client = new OpenAI({ apiKey });
  return {
    async generateImage(prompt) {
      const response = await client.images.generate({
        model: env.openaiImageModel(),
        prompt,
        size: "1536x1024",
        quality: env.openaiImageQuality(),
        output_format: "webp",
        output_compression: 80,
        n: 1,
      });
      const base64 = response.data?.[0]?.b64_json;
      if (!base64) throw new Error("Image generation returned no image data.");
      return { base64, mimeType: "image/webp" };
    },
  };
}
