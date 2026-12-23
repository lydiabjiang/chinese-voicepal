import express, { type Request, type Response } from "express";
import { z } from "zod";
import { scenarioById, speakersOf, type Scenario } from "../shared/scenarios.ts";
import { voiceOf } from "../shared/voices.ts";
import { chatModel, connected, explain, fill, teacherModel, write, type Message } from "./gemini.ts";
import { limited, spent } from "./limits.ts";
import { askPrompt, characterPrompt, reviewPrompt, suggestPrompt } from "./prompts.ts";
import { speech } from "./speech.ts";

/* ---------- requests ---------- */

const Body = z.object({
  scenarioId: z.string().max(40),
  level: z.enum(["beginner", "elementary", "intermediate"]),
  history: z
    .array(z.object({ who: z.enum(["them", "you"]), text: z.string().min(1).max(600), en: z.string().max(1200).optional(), spoken: z.boolean().optional(), by: z.string().max(40).optional() }))
    .min(1)
    .max(120),
});
type Conversation = z.infer<typeof Body>;

const AskBody = Body.extend({ question: z.string().min(1).max(600) });

/** The Chinese name of whoever said a line. */
const nameOf = (s: Scenario, by?: string) => (speakersOf(s).find((c) => c.id === by) ?? s.character).zh;

function toMessages(s: Scenario, history: Conversation["history"]): Message[] {
  const messages: Message[] = [{ from: "user", text: "(The learner arrives. You speak first.)" }];
  for (const t of history) {
    const from = t.who === "you" ? "user" : "model";
    const text = from === "user" ? t.text : `${s.others ? `${nameOf(s, t.by)}：` : ""}${t.text}\nEN: ${t.en ?? ""}`;
    const last = messages[messages.length - 1];
    // In a group, what several people say in a row was one answer.
    if (from === "model" && last.from === "model") last.text += `\n${text}`;
    else messages.push({ from, text });
  }
  return messages;
}

function toTranscript(s: Scenario, history: Conversation["history"]): string {
  const lines = history.map(
    (t) => `${t.who === "you" ? `Learner (${t.spoken ? "spoken" : "typed"})` : nameOf(s, t.by)}: ${t.text}`,
  );
  return `<conversation>\n${lines.join("\n")}\n</conversation>`;
}

function read<T extends Conversation>(schema: z.ZodType<T>, req: Request, res: Response) {
  const parsed = schema.safeParse(req.body);
  const scenario = parsed.success ? scenarioById(parsed.data.scenarioId) : undefined;
  if (!parsed.success || !scenario) {
    res.status(400).json({ error: "That request wasn't valid." });
    return null;
  }
  return { body: parsed.data, scenario };
}

/** Stops work when the learner leaves, or after a minute. */
function until(res: Response) {
  const gone = new AbortController();
  res.on("close", () => gone.abort());
  return { gone: gone.signal, signal: AbortSignal.any([gone.signal, AbortSignal.timeout(60_000)]) };
}

/** Streams text as newline-delimited JSON: {delta} lines, then {done} or {error}. */
async function streamText(res: Response, model: string, system: string, messages: Message[]) {
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  const send = (o: object) => res.write(`${JSON.stringify(o)}\n`);
  const { gone, signal } = until(res);
  if (!(await connected())) {
    send({ error: "Gemini isn't connected." });
    return res.end();
  }
  try {
    for await (const delta of write(model, system, messages, signal)) send({ delta });
    send({ done: true });
  } catch (err) {
    if (gone.aborted) return;
    console.error("Reply:", (err as Error).message);
    send({ error: explain(err) });
  }
  res.end();
}

async function structured<S extends z.ZodType>(res: Response, schema: S, system: string, content: string) {
  const { gone, signal } = until(res);
  if (!(await connected())) return res.status(503).json({ error: "Gemini isn't connected." });
  try {
    return res.json(await fill(teacherModel(), schema, system, content, signal));
  } catch (err) {
    if (gone.aborted) return;
    console.error("Teacher:", (err as Error).message);
    return res.status(502).json({ error: explain(err) });
  }
}

const Review = z.object({
  verdict: z.enum(["good", "polish", "fix"]),
  corrected: z.string(),
  note: z.string(),
  goalsMet: z.array(z.number().int()),
});
const Suggestions = z.object({
  tip: z.string(),
  replies: z.array(z.object({ zh: z.string(), en: z.string() })),
});

/* ---------- routes ---------- */

export const app = express();
app.disable("x-powered-by");

const routes = express.Router();
/** Everything that spends Gemini credit is a POST. Limits come first, so refused requests cost nothing. */
routes.post("/*path", limited, express.json({ limit: "200kb" }));

routes.get("/status", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ live: !spent() && (await connected()) });
});

routes.post("/chat", async (req, res) => {
  const r = read(Body, req, res);
  if (!r) return;
  await streamText(res, chatModel(), characterPrompt(r.scenario, r.body.level), toMessages(r.scenario, r.body.history));
});

routes.post("/teacher/review", async (req, res) => {
  const r = read(Body, req, res);
  if (!r) return;
  await structured(res, Review, reviewPrompt(r.scenario, r.body.level), toTranscript(r.scenario, r.body.history));
});

routes.post("/teacher/suggest", async (req, res) => {
  const r = read(Body, req, res);
  if (!r) return;
  await structured(res, Suggestions, suggestPrompt(r.scenario, r.body.level), toTranscript(r.scenario, r.body.history));
});

routes.post("/teacher/ask", async (req, res) => {
  const r = read(AskBody, req, res);
  if (!r) return;
  await streamText(res, teacherModel(), askPrompt(r.scenario, r.body.level), [
    { from: "user", text: `${toTranscript(r.scenario, r.body.history)}\n\nThe learner asks you: ${r.body.question}` },
  ]);
});

const SpeechBody = z.object({ who: z.string().max(40), text: z.string().trim().min(1).max(600), slow: z.boolean() });

/** Speaks one line. The body is raw 16-bit mono PCM at 24 kHz, sent as Gemini produces it. */
routes.post("/speech", async (req, res) => {
  const parsed = SpeechBody.safeParse(req.body);
  const voice = parsed.success ? voiceOf(parsed.data.who) : undefined;
  if (!parsed.success || !voice) return void res.status(400).json({ error: "That request wasn't valid." });
  if (!process.env.GEMINI_API_KEY) return void res.status(503).json({ error: "Gemini isn't connected." });
  const { gone, signal } = until(res);
  try {
    for await (const chunk of speech(parsed.data.text, voice, parsed.data.slow, signal)) {
      if (!res.headersSent) res.setHeader("Content-Type", "application/octet-stream");
      res.write(chunk);
    }
    res.end();
  } catch (err) {
    if (gone.aborted) return;
    console.error("Speech:", (err as Error).message);
    // Once audio has gone out, breaking the connection is the only way to say it is incomplete.
    if (res.headersSent) res.destroy();
    else res.status(502).json({ error: "Gemini couldn't speak that line." });
  }
});

app.use("/api", routes);
