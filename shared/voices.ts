import { SCENARIOS, scenarioById, type Voice } from "./scenarios.ts";

/** A native Mandarin voice, because this is the one learners copy. */
export const TEACHER_VOICE: Voice = { gender: "f", name: "zh-cn-techagent-1", style: "patient, encouraging and clearly articulated, at a relaxed pace" };

/** What characters say in scripted practice when an answer doesn't fit. */
export const NOT_CHINESE = { zh: "不好意思，我没听懂。你能用中文说吗？", en: "Sorry, I didn't catch that. Could you say it in Chinese?" };
export const SAY_AGAIN = { zh: "嗯？不好意思，你再说一遍，好吗？", en: "Hm? Sorry, could you say that again?" };
export const GOODBYE = { zh: "谢谢，再见！", en: "Thank you, goodbye!" };

/** `who` is a scenario id, or "teacher". */
export type Line = { who: string; text: string; slow: boolean };

export const voiceOf = (who: string): Voice | undefined => (who === "teacher" ? TEACHER_VOICE : scenarioById(who)?.character.voice);

export const styleOf = (voice: Voice, slow: boolean) => (slow ? `${voice.style}, speaking very slowly with a small gap between phrases` : voice.style);

/** Names a recording. It covers the voice and style too, so changing either makes a new recording. */
export function lineId({ who, text, slow }: Line): string {
  const voice = voiceOf(who);
  const s = voice ? `${voice.name}|${styleOf(voice, slow)}|${text}` : text;
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 2654435761);
    b = Math.imul(b ^ s.charCodeAt(i), 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `${who}-${(b >>> 0).toString(16).padStart(8, "0")}${(a >>> 0).toString(16).padStart(8, "0")}`;
}

/** Every line that is known in advance, each at both speeds. */
export function knownLines(): Line[] {
  const lines = SCENARIOS.flatMap((s) => [
    ...[...s.beats, NOT_CHINESE, SAY_AGAIN].map((b) => ({ who: s.id, text: b.zh })),
    ...[...s.words, ...s.beats.flatMap((b) => b.replies)].map((p) => ({ who: "teacher", text: p.zh })),
  ]);
  lines.push({ who: "teacher", text: GOODBYE.zh });
  const all = lines.flatMap((l) => [{ ...l, slow: false }, { ...l, slow: true }]);
  return [...new Map(all.map((l) => [lineId(l), l])).values()];
}
