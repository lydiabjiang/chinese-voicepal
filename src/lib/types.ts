import type { Phrase } from "../../shared/scenarios.ts";

export type Review = { verdict: "good" | "polish" | "fix"; corrected: string; note: string; goalsMet: number[] };

export type Turn = {
  id: number;
  who: "them" | "you";
  /** The speaker's id, when it isn't the learner. */
  by?: string;
  zh: string;
  en: string;
  spoken?: boolean;
  streaming?: boolean;
  review?: Review;
};

/** An entry in the teacher's margin. */
export type Note =
  | { id: number; kind: "review"; turnId: number; said: string; review: Review }
  | { id: number; kind: "suggest"; tip: string; replies: Phrase[] }
  | { id: number; kind: "ask"; question: string; answer: string; streaming: boolean; error?: string }
  | { id: number; kind: "message"; text: string };
