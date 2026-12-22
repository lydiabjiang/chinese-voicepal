import type { Voice } from "../shared/scenarios.ts";
import { styleOf } from "../shared/voices.ts";
import { GeminiError, interact } from "./gemini.ts";

const model = () => process.env.GEMINI_SPEECH_MODEL || "gemini-3.8-flash-tts";
export const SAMPLE_RATE = 24_000;

/** Streams a line from Gemini as 16-bit mono PCM at SAMPLE_RATE. Throws if it doesn't finish properly. */
export async function* speech(text: string, voice: Voice, slow: boolean, signal: AbortSignal): AsyncGenerator<Buffer> {
  let heard = false;
  for await (const delta of interact({
    model: model(),
    input: [{
      type: "user_input",
      // Angle brackets and pipes are stage directions to this model, never part of a line.
      content: [{ type: "text", text: text.replace(/[<>|]/g, " "), annotations: [{ type: "speech_metadata", style: styleOf(voice, slow) }] }],
    }],
    response_format: { type: "audio" },
    generation_config: { speech_config: [{ voice: voice.name }] },
  }, signal)) {
    if (delta.type !== "audio" || !delta.data) continue;
    heard = true;
    yield Buffer.from(delta.data, "base64");
  }
  if (!heard) throw new GeminiError(0, "Nothing was said.");
}
