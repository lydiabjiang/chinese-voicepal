import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Phrase, Scenario } from "../../shared/scenarios.ts";
import type { Note } from "../lib/types.ts";
import { Bubble } from "./Bubble.tsx";
import { PlayButton, Zh } from "./Zh.tsx";

type Props = {
  scenario: Scenario;
  notes: Note[];
  goals: number[];
  live: boolean;
  busy: boolean;
  nudge: boolean;
  pinyin: boolean;
  speaking: string | null;
  loudness: () => number;
  onSpeak: (key: string, text: string) => void;
  onUse: (text: string) => void;
  onSuggest: () => void;
  onAsk: (question: string) => void;
  onClose: () => void;
};

export function TeacherPanel(p: Props) {
  const [question, setQuestion] = useState("");
  const feed = useRef<HTMLDivElement>(null);
  const latest = p.notes[p.notes.length - 1];

  useEffect(() => {
    const el = feed.current;
    if (el && latest) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [latest]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim() || p.busy) return;
    p.onAsk(question.trim());
    setQuestion("");
  };

  const phrase = (x: Phrase, key: string) => (
    <div className="phrase" key={key}>
      <PlayButton playing={p.speaking === key} onClick={() => p.onSpeak(key, x.zh)} label={`Hear ${x.zh}`} />
      <div><Zh text={x.zh} pinyin={p.pinyin} />{x.en && <small>{x.en}</small>}</div>
      <button type="button" className="use" onClick={() => p.onUse(x.zh)} aria-label={`Use ${x.zh}`}>Use</button>
    </div>
  );

  return (
    <aside className="teacher" aria-label="Teacher Lin">
      <div className="teacher-head">
        <Bubble id="teacher" mood={p.busy ? "thinking" : p.speaking?.startsWith("t-") ? "speaking" : "idle"} loudness={p.loudness} />
        <div>
          <h2>Teacher Lin <span lang="zh-CN" className="zh">林老师</span></h2>
          <p className="muted" aria-live="polite">
            {p.busy ? "Thinking…" : p.nudge ? "Take your time. I can suggest a reply." : `Only you can hear her.`}
          </p>
        </div>
        <button type="button" className="plain close" onClick={p.onClose} aria-label="Hide teacher">✕</button>
      </div>

      <div className="feed" ref={feed}>
        <section className="goals">
          <h3>Try to</h3>
          <ul>
            {p.scenario.goals.map((g, i) => (
              <li key={g.en} className={p.goals.includes(i) ? "done" : ""}>
                <i aria-hidden="true" />{g.en}{p.goals.includes(i) && <span className="sr"> (done)</span>}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>Words for this room</h3>
          <div className="words">
            {p.scenario.words.map((w) => (
              <button key={w.zh} type="button" onClick={() => p.onSpeak(`t-${w.zh}`, w.zh)} title={`Hear ${w.zh}`}>
                <Zh text={w.zh} pinyin={p.pinyin} /><small>{w.en}</small>
              </button>
            ))}
          </div>
        </section>
        <div aria-live="polite">
          {p.notes.map((n) => {
            if (n.kind === "review") {
              const { verdict, corrected, note } = n.review;
              if (verdict === "good") return <p key={n.id} id={`note-${n.id}`} className="note good"><b>Good.</b> {note}</p>;
              return (
                <section key={n.id} id={`note-${n.id}`} className="note red">
                  <p className="said"><s lang="zh-CN" className="zh">{n.said}</s></p>
                  {corrected && phrase({ zh: corrected, en: "" }, `t-${n.id}`)}
                  <p>{note}</p>
                </section>
              );
            }
            if (n.kind === "suggest") {
              return (
                <section key={n.id} className="note">
                  <p>{n.tip}</p>
                  {n.replies.map((r, i) => phrase(r, `t-${n.id}-${i}`))}
                </section>
              );
            }
            if (n.kind === "message") return <p key={n.id} className="note">{n.text}</p>;
            return (
              <section key={n.id} className="note">
                <p className="question">{n.question}</p>
                {n.answer.split("\n").filter((l) => l.trim()).map((line, i) => {
                  const m = line.match(/^([^|]*\p{Script=Han}[^|]*)\|(.*)$/u);
                  return m ? phrase({ zh: m[1].trim(), en: m[2].trim() }, `t-${n.id}-${i}`) : <p key={i}>{line}</p>;
                })}
                {n.error && <p className="problem">{n.error}</p>}
              </section>
            );
          })}
        </div>
      </div>

      <div className="teacher-ask">
        <div className="chips">
          <button type="button" disabled={p.busy} onClick={p.onSuggest} className={p.nudge ? "hint" : ""}>What can I say?</button>
          {p.live && <button type="button" disabled={p.busy} onClick={() => p.onAsk("What did they just say? Explain the last line.")}>Explain that line</button>}
          {p.live && <button type="button" disabled={p.busy} onClick={() => p.onAsk("How is my Chinese in this conversation so far? What one thing should I work on?")}>How am I doing?</button>}
        </div>
        <form onSubmit={submit}>
          <label className="sr" htmlFor="ask">Ask Teacher Lin</label>
          <input id="ask" value={question} maxLength={500} autoComplete="off" onChange={(e) => setQuestion(e.target.value)} placeholder="Ask in English: how do I say…?" />
          <button className="plain caps" disabled={p.busy || !question.trim()}>Ask</button>
        </form>
      </div>
    </aside>
  );
}
