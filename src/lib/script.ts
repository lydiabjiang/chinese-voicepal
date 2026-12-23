import { linesOf, type Phrase, type Scenario } from "../../shared/scenarios.ts";
import { GOODBYE, NOT_CHINESE, SAY_AGAIN } from "../../shared/voices.ts";
import type { Review } from "./types.ts";

/**
 * Scripted practice: plays a written scene when Gemini isn't connected.
 * It recognises on-topic answers and a handful of classic learner mistakes, and
 * says so plainly when it can't judge something.
 */

export const hasChinese = (s: string) => /\p{Script=Han}/u.test(s);

const COMMON_MISTAKES: { find: RegExp; replace: string; note: string }[] = [
  { find: /(?<![第十])二(个|杯|斤|位|份|瓶|张|碗|天|把)/, replace: "两$1", note: "Before a measure word, “two” is 两, not 二." },
  { find: /([一两三])个(咖啡|茶|拿铁|美式|水)/, replace: "$1杯$2", note: "Drinks are counted in cups: use 杯, not 个." },
  { find: /不有/, replace: "没有", note: "有 is always negated with 没, never 不." },
  { find: /我是(很|非常)(好|高兴|累|忙|饿)/, replace: "我$1$2", note: "Adjectives don't need 是. 很 already links them." },
  { find: /(很|太)是/, replace: "$1", note: "Adjectives don't need 是." },
  { find: /我(.{1,4})和(喜欢|想|要)/, replace: "我$1，也$2", note: "和 only joins nouns. Use 也 to add a second verb." },
];

export type ScriptStep = { reply: (Phrase & { by: string })[]; next: number };

export function scriptReply(s: Scenario, beat: number, said: string, misses: number): ScriptStep {
  const last = s.beats.length - 1;
  if (beat >= last) return { reply: linesOf(s, s.beats[last]), next: last };
  if (!hasChinese(said)) {
    return { reply: [{ by: s.id, ...NOT_CHINESE }], next: beat };
  }
  if (new RegExp(s.beats[beat].accept).test(said) || misses > 0) return { reply: linesOf(s, s.beats[beat + 1]), next: beat + 1 };
  return { reply: [{ by: s.id, ...SAY_AGAIN }], next: beat };
}

export function scriptReview(s: Scenario, beat: number, said: string, allSaid: string[]): Review {
  const goalsMet = s.goals.flatMap((g, i) => (allSaid.some((t) => new RegExp(g.match).test(t)) ? [i] : []));
  const current = s.beats[beat];
  const model = current.replies[0]?.zh ?? "";
  if (!hasChinese(said)) {
    return { verdict: "fix", corrected: model, note: "Try it in Chinese. Here is one way to answer.", goalsMet };
  }
  const slip = COMMON_MISTAKES.find((m) => m.find.test(said));
  if (slip) return { verdict: "fix", corrected: said.replace(slip.find, slip.replace), note: slip.note, goalsMet };
  if (!current.accept || new RegExp(current.accept).test(said)) {
    return { verdict: "good", corrected: "", note: "That answers the question. Keep going.", goalsMet };
  }
  return {
    verdict: "polish",
    corrected: model,
    note: "I can't judge this one from the script, but this answer would fit here.",
    goalsMet,
  };
}

export function scriptSuggest(s: Scenario, beat: number): { tip: string; replies: Phrase[] } {
  const b = s.beats[beat];
  return b.replies.length
    ? { tip: `You've just heard: “${linesOf(s, b).map((l) => l.en).join(" ")}”`, replies: b.replies }
    : { tip: "The scene is winding up, so a goodbye is all you need.", replies: [GOODBYE] };
}
