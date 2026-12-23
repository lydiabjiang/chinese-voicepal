import type { Level, Phrase, Speaker } from "../../shared/scenarios.ts";
import type { Review, Turn } from "./types.ts";

export type Conversation = {
  scenarioId: string;
  level: Level;
  history: { who: Turn["who"]; text: string; en?: string; spoken?: boolean; by?: string }[];
};

/** A random id for this browser, only used to share out the server's Gemini credit fairly. */
function visitor() {
  try {
    let id = localStorage.getItem("voicepal-visitor");
    if (!id) localStorage.setItem("voicepal-visitor", (id = crypto.randomUUID()));
    return id;
  } catch {
    return "";
  }
}

export const post = (path: `/api/${string}`, body: unknown, signal?: AbortSignal) =>
  fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Visitor": visitor() },
    body: JSON.stringify(body),
    signal,
  });

const OFFLINE = "Couldn't reach VoicePal. Check your connection and try again.";

export async function fetchLive(): Promise<boolean> {
  try {
    const res = await fetch("/api/status");
    return res.ok && Boolean((await res.json()).live);
  } catch {
    return false;
  }
}

async function json<T>(path: `/api/${string}`, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await post(path, body, signal).catch((e) => {
    throw signal?.aborted ? e : new Error(OFFLINE);
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? OFFLINE);
  return data as T;
}

/** Calls onText with the full text so far each time more arrives. */
async function stream(path: `/api/${string}`, body: unknown, onText: (full: string) => void, signal: AbortSignal) {
  const res = await post(path, body, signal).catch((e) => {
    throw signal.aborted ? e : new Error(OFFLINE);
  });
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? OFFLINE);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let full = "";
  let finished = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line) continue;
      const event = JSON.parse(line) as { delta?: string; done?: boolean; error?: string };
      if (event.error) throw new Error(event.error);
      if (event.done) finished = true;
      if (event.delta) onText((full += event.delta));
    }
  }
  if (!finished) throw new Error("The connection dropped. Try again.");
  return full;
}

export const api = {
  chat: (c: Conversation, onText: (t: string) => void, signal: AbortSignal) => stream("/api/chat", c, onText, signal),
  ask: (c: Conversation, question: string, onText: (t: string) => void, signal: AbortSignal) =>
    stream("/api/teacher/ask", { ...c, question }, onText, signal),
  review: (c: Conversation, signal: AbortSignal) => json<Review>("/api/teacher/review", c, signal),
  suggest: (c: Conversation, signal: AbortSignal) =>
    json<{ tip: string; replies: Phrase[] }>("/api/teacher/suggest", c, signal),
};

/** Splits the character's two-line reply. `complete` is true once the Chinese line has ended. */
export function splitReply(raw: string): { zh: string; en: string; complete: boolean } {
  const text = raw.trimStart();
  const at = text.search(/\s*(\n|EN:)/);
  if (at < 0) return { zh: text, en: "", complete: false };
  return {
    zh: text.slice(0, at).trim(),
    en: text.slice(at).replace(/^\s*(E|EN|EN:)?\s*$/, "").replace(/^\s*EN:\s*/, "").trim(),
    complete: true,
  };
}

type Part = { by: string; zh: string; en: string; complete: boolean };

/** Splits a reply into who said what. In a group, each person's part starts with their name and a colon. */
export function splitReplies(raw: string, speakers: Speaker[]): Part[] {
  const [main] = speakers;
  const all = (parts: Part[]) => parts.filter((p) => p.zh);
  if (speakers.length === 1) return all([{ by: main.id, ...splitReply(raw) }]);
  const names = speakers.flatMap((s) => [s.zh, s.name]).join("|");
  const starts = [...raw.matchAll(new RegExp(`(?:^|\\n)\\s*(${names})\\s*[：:]`, "g"))];
  // Until the first line is over, this may just be a name that is still arriving.
  if (!starts.length) return raw.includes("\n") ? all([{ by: main.id, ...splitReply(raw) }]) : [];
  return all(starts.map((m, i) => {
    const { zh, en, complete } = splitReply(raw.slice(m.index + m[0].length, starts[i + 1]?.index));
    const by = speakers.find((s) => s.zh === m[1] || s.name === m[1])!.id;
    // The next person's name can start arriving below the English.
    return { by, zh, en: en.split("\n")[0].trim(), complete };
  }));
}
