import { z } from "zod";

const API = "https://generativelanguage.googleapis.com/v1beta";

/** Read when used, because .env is loaded after this file. */
export const chatModel = () => process.env.GEMINI_CHAT_MODEL || "gemini-3.8-flash";
export const teacherModel = () => process.env.GEMINI_TEACHER_MODEL || "gemini-3.8-flash";

const headers = () => ({ "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" });

export class GeminiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** What to tell the learner when a call fails. */
export function explain(err: unknown): string {
  if (err instanceof Error && err.name === "TimeoutError") return "Gemini took too long to answer. Try again.";
  if (!(err instanceof GeminiError)) return "Couldn't reach Gemini. Check your connection and try again.";
  if (err.status === 429) return "Gemini's usage limit was reached. Wait a moment and try again, or check your plan.";
  if (err.status === 401 || err.status === 403 || /api.?key/i.test(err.message)) return "Gemini didn't accept the API key. Check GEMINI_API_KEY.";
  if (err.status === 0) return "That reply was cut short. Try again.";
  return `Gemini returned an error (${err.status}). Try again.`;
}

/* ---------- connection ---------- */

let ready = false;
let checkedAt = 0;
let checking: Promise<boolean> | null = null;

/** Connected means a real (free) API call worked, not just that a key exists. */
export function connected(): Promise<boolean> {
  if (ready) return Promise.resolve(true);
  if (checking) return checking;
  if (!process.env.GEMINI_API_KEY || Date.now() - checkedAt < 3000) return Promise.resolve(false);
  checking = Promise.all([...new Set([chatModel(), teacherModel()])].map((m) => fetch(`${API}/models/${m}`, { headers: headers(), signal: AbortSignal.timeout(8000) })))
    .then((all) => (ready = all.every((r) => r.ok)))
    .catch(() => false)
    .finally(() => {
      checkedAt = Date.now();
      checking = null;
    });
  return checking;
}

/* ---------- calls ---------- */

type Delta = { type: string; text?: string; data?: string };

/** Runs one request and yields what it produces. Throws unless it finishes properly. */
export async function* interact(body: object, signal: AbortSignal): AsyncGenerator<Delta> {
  const res = await fetch(`${API}/interactions`, {
    method: "POST",
    headers: headers(),
    // store: false, because nothing here is needed by Google for a later turn.
    body: JSON.stringify({ ...body, stream: true, store: false }),
    signal,
  });
  if (!res.ok || !res.body) {
    if (res.status === 401 || res.status === 403) ready = false;
    throw new GeminiError(res.status, (await res.text()).slice(0, 300));
  }
  const decoder = new TextDecoder();
  let buffer = "";
  let status = "";
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:") || line.includes("[DONE]")) continue;
      const event = JSON.parse(line.slice(5));
      if (event.event_type === "error") throw new GeminiError(502, JSON.stringify(event.error ?? event).slice(0, 300));
      if (event.event_type === "interaction.completed") status = event.interaction?.status;
      if (event.event_type === "step.delta" && event.delta) yield event.delta;
    }
  }
  if (status !== "completed") throw new GeminiError(0, `Ended as ${status || "disconnected"}.`);
}

export type Message = { from: "user" | "model"; text: string };

const step = (m: Message) => ({ type: m.from === "user" ? "user_input" : "model_output", content: [{ type: "text", text: m.text }] });

/** Streams a written answer, piece by piece. */
export async function* write(model: string, system: string, messages: Message[], signal: AbortSignal, format?: object): AsyncGenerator<string> {
  let some = false;
  for await (const delta of interact({
    model,
    system_instruction: system,
    input: messages.map(step),
    generation_config: { thinking_level: "low", max_output_tokens: 8000 },
    ...(format && { response_format: format }),
  }, signal)) {
    if (delta.type === "text" && delta.text) {
      some = true;
      yield delta.text;
    }
  }
  if (!some) throw new GeminiError(0, "Nothing was written.");
}

/** Asks for an answer in a fixed shape, and checks that it has it. */
export async function fill<S extends z.ZodType>(model: string, schema: S, system: string, content: string, signal: AbortSignal): Promise<z.infer<S>> {
  const { $schema: _, ...shape } = z.toJSONSchema(schema);
  let text = "";
  for await (const t of write(model, system, [{ from: "user", text: content }], signal, { type: "text", mime_type: "application/json", schema: shape })) text += t;
  try {
    return schema.parse(JSON.parse(text));
  } catch {
    throw new GeminiError(0, `Unusable answer: ${text.slice(0, 200)}`);
  }
}
