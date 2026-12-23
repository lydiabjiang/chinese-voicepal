import { SCENARIOS, linesOf, speakersOf, type Voice } from "./scenarios.ts";

/** A native Mandarin voice, because this is the one learners copy. */
export const TEACHER_VOICE: Voice = { gender: "f", name: "zh-cn-techagent-1", style: "patient, encouraging and clearly articulated, at a relaxed pace" };

/** What characters say in scripted practice when an answer doesn't fit. */
export const NOT_CHINESE = { zh: "不好意思，我没听懂。你能用中文说吗？", en: "Sorry, I didn't catch that. Could you say it in Chinese?" };
export const SAY_AGAIN = { zh: "嗯？不好意思，你再说一遍，好吗？", en: "Hm? Sorry, could you say that again?" };
export const GOODBYE = { zh: "谢谢，再见！", en: "Thank you, goodbye!" };

/** `who` is a speaker id (the scenario id, for its main character), or "teacher". */
export type Line = { who: string; text: string; slow: boolean };

const VOICES = new Map<string, Voice>([["teacher", TEACHER_VOICE], ...SCENARIOS.flatMap((s) => speakersOf(s).map((c): [string, Voice] => [c.id, c.voice]))]);
export const voiceOf = (who: string): Voice | undefined => VOICES.get(who);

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

/** Every line that is known in advance, each at both speeds. Dishes on a menu are short, so one speed is enough. */
export function knownLines(): Line[] {
  const lines = SCENARIOS.flatMap((s) => [
    ...s.beats.flatMap((b) => linesOf(s, b)).map((l) => ({ who: l.by, text: l.zh })),
    ...[NOT_CHINESE, SAY_AGAIN].map((l) => ({ who: s.id, text: l.zh })),
    ...[...s.words, ...s.beats.flatMap((b) => b.replies)].map((p) => ({ who: "teacher", text: p.zh })),
  ]);
  lines.push({ who: "teacher", text: GOODBYE.zh });
  const dishes = SCENARIOS.flatMap((s) => s.menu?.sections.flatMap((x) => x.dishes) ?? []).map((d) => ({ who: "teacher", text: d.zh, slow: false }));
  const all = [...lines.flatMap((l) => [{ ...l, slow: false }, { ...l, slow: true }]), ...dishes];
  return [...new Map(all.map((l) => [lineId(l), l])).values()];
}
