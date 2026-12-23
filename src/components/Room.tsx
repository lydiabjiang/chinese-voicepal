import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { linesOf, speakersOf, type Phrase, type Scenario } from "../../shared/scenarios.ts";
import { api, splitReplies, type Conversation } from "../lib/api.ts";
import { scriptReply, scriptReview, scriptSuggest } from "../lib/script.ts";
import { useListener, useSpeaker } from "../lib/speech.ts";
import type { Settings } from "../lib/store.ts";
import type { Note, Review, Turn } from "../lib/types.ts";
import { Bubble, type Mood } from "./Bubble.tsx";
import { MenuSheet } from "./MenuSheet.tsx";
import { Scene } from "./Scene.tsx";
import { TeacherPanel } from "./TeacherPanel.tsx";
import { PlayButton, Zh } from "./Zh.tsx";

const NUDGE_AFTER = 25_000;

type Props = {
  scenario: Scenario;
  settings: Settings;
  live: boolean | null;
  onGoals: (id: string, goals: number[]) => void;
};

export function Room({ scenario, settings, live, onGoals }: Props) {
  const cast = useMemo(() => speakersOf(scenario), [scenario]);
  const opening = useMemo(() => linesOf(scenario, scenario.beats[0]).map((l, id): Turn => ({ id, who: "them", ...l })), [scenario]);
  const nameOf = (by?: string) => (cast.find((c) => c.id === by) ?? cast[0]).name;
  const [turns, setTurns] = useState<Turn[]>(opening);
  const [notes, setNotes] = useState<Note[]>([]);
  const [goals, setGoals] = useState<number[]>([]);
  const [draft, setDraft] = useState("");
  const [draftSpoken, setDraftSpoken] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const [teacherBusy, setTeacherBusy] = useState(false);
  const [teacherOpen, setTeacherOpen] = useState(() => matchMedia("(min-width: 1000px)").matches);
  const [unread, setUnread] = useState(0);
  const [nudge, setNudge] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const ids = useRef(100);
  const script = useRef({ beat: 0, misses: 0 });
  const abort = useRef<AbortController>(new AbortController());
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const summary = useRef<HTMLDialogElement>(null);

  // Async callbacks need the current values, not the ones from when they were created.
  const now = useRef({ turns, settings, teacherOpen });
  now.current = { turns, settings, teacherOpen };

  const { speak, stop, speaking, loudness, problem: voiceProblem } = useSpeaker();

  // Lines waiting to be heard. In a group, people speak one after another.
  const queue = useRef({ round: 0, tail: Promise.resolve() });
  const hush = useCallback(() => {
    queue.current.round++;
    stop();
  }, [stop]);
  const sayNext = useCallback(
    (t: Pick<Turn, "id" | "zh" | "by">) => {
      const q = queue.current;
      const { round } = q;
      q.tail = q.tail.then(async () => {
        if (round !== q.round || !now.current.settings.voice) return;
        const finished = await speak(`turn-${t.id}`, t.zh, t.by ?? scenario.id, now.current.settings.slow);
        if (!finished && round === q.round) q.round++;
      });
    },
    [speak, scenario.id],
  );
  /** Something the learner asked to hear. It replaces whatever is being said. */
  const play = (key: string, text: string, who: string, slow = settings.slow) => {
    queue.current.round++;
    void speak(key, text, who, slow);
  };

  // Arrive: the other person speaks first.
  useEffect(() => {
    abort.current = new AbortController();
    const t = setTimeout(() => opening.forEach(sayNext), 500);
    return () => {
      clearTimeout(t);
      abort.current.abort();
      hush();
    };
  }, [opening, sayNext, hush]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [turns, waiting, error]);

  const patch = (id: number, change: Partial<Turn>) =>
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...change } : t)));

  const addNote = (note: Note) => {
    setNotes((all) => [...all, note]);
    if (!now.current.teacherOpen) setUnread((n) => n + 1);
  };

  const conversation = (list: Turn[]): Conversation => ({
    scenarioId: scenario.id,
    level: now.current.settings.level,
    history: list.slice(-100).map((t) => ({ who: t.who, text: t.zh, en: t.en || undefined, spoken: t.spoken, by: t.by })),
  });

  const applyReview = (turn: Turn, review: Review) => {
    patch(turn.id, { review });
    const valid = review.goalsMet.filter((g) => g >= 0 && g < scenario.goals.length);
    setGoals((g) => [...new Set([...g, ...valid])]);
    onGoals(scenario.id, valid);
    addNote({ id: ids.current++, kind: "review", turnId: turn.id, said: turn.zh, review });
  };

  /** Gets the answer to the conversation so far. Also used to retry. */
  const reply = async (list: Turn[]) => {
    const { signal } = abort.current;
    const mine: number[] = [];
    const idAt = (i: number) => (mine[i] ??= ids.current++);
    setWaiting(true);
    setError("");
    try {
      if (live) {
        let spoken = 0;
        const show = (raw: string, over = false) => {
          const parts = splitReplies(raw, cast);
          if (!parts.length) return;
          setWaiting(false);
          const said = parts.map((p, i): Turn => ({ id: idAt(i), who: "them", by: p.by, zh: p.zh, en: p.en, streaming: !over }));
          setTurns((all) => [...all.filter((t) => !mine.includes(t.id)), ...said]);
          while (spoken < parts.length && (over || parts[spoken].complete)) sayNext(said[spoken++]);
        };
        const full = await api.chat(conversation(list), show, signal);
        show(full, true);
        if (!mine.length) throw new Error("No reply came back. Try again.");
      } else {
        const heard = list[list.length - 1].zh;
        const { beat, misses } = script.current;
        const step = scriptReply(scenario, beat, heard, misses);
        script.current = { beat: step.next, misses: step.next === beat ? misses + 1 : 0 };
        await new Promise((r) => setTimeout(r, 900));
        if (signal.aborted) return;
        const said = step.reply.map((l: Phrase & { by: string }, i): Turn => ({ id: idAt(i), who: "them", ...l }));
        setTurns((all) => [...all, ...said]);
        said.forEach(sayNext);
      }
    } catch (e) {
      if (signal.aborted) return;
      setTurns((all) => all.filter((t) => !mine.includes(t.id)));
      hush();
      setError((e as Error).message);
    }
    setWaiting(false);
  };

  const busy = waiting || live === null || turns[turns.length - 1].streaming === true;

  const send = (raw: string, spoken: boolean) => {
    const text = raw.trim();
    if (!text || busy) return;
    hush();
    setDraft("");
    setDraftSpoken(false);
    setNudge(false);
    const turn: Turn = { id: ids.current++, who: "you", zh: text, en: "", spoken };
    const list = [...now.current.turns, turn];
    setTurns(list);
    const { signal } = abort.current;
    if (live) {
      // The teacher reads along while the character answers, so feedback never holds things up.
      api.review(conversation(list), signal).then((r) => applyReview(turn, r), (e) => {
        if (!signal.aborted) addNote({ id: ids.current++, kind: "message", text: `I couldn't check “${text}”. ${(e as Error).message}` });
      });
    } else {
      applyReview(turn, scriptReview(scenario, script.current.beat, text, list.filter((t) => t.who === "you").map((t) => t.zh)));
    }
    void reply(list);
  };

  const mic = useListener((text, final) => {
    setDraft(text);
    setDraftSpoken(true);
    if (!final) return;
    if (now.current.settings.autoSend) send(text, true);
    else input.current?.focus();
  });

  const toggleMic = () => {
    if (mic.listening) return mic.finish();
    hush();
    setNudge(false);
    mic.start();
  };

  const suggest = async () => {
    setNudge(false);
    if (!live) return addNote({ id: ids.current++, kind: "suggest", ...scriptSuggest(scenario, script.current.beat) });
    const { signal } = abort.current;
    setTeacherBusy(true);
    try {
      addNote({ id: ids.current++, kind: "suggest", ...(await api.suggest(conversation(now.current.turns), signal)) });
    } catch (e) {
      if (!signal.aborted) addNote({ id: ids.current++, kind: "message", text: (e as Error).message });
    }
    setTeacherBusy(false);
  };

  const ask = async (question: string) => {
    if (!live) {
      addNote({ id: ids.current++, kind: "message", text: "I can only answer open questions once Gemini is connected. For now, here is what fits this moment." });
      return suggest();
    }
    const { signal } = abort.current;
    const id = ids.current++;
    const change = (c: { answer?: string; streaming?: boolean; error?: string }) =>
      setNotes((all) => all.map((n) => (n.id === id && n.kind === "ask" ? { ...n, ...c } : n)));
    addNote({ id, kind: "ask", question, answer: "", streaming: true });
    setTeacherBusy(true);
    try {
      await api.ask(conversation(now.current.turns), question, (answer) => change({ answer }), signal);
      change({ streaming: false });
    } catch (e) {
      if (!signal.aborted) change({ streaming: false, error: (e as Error).message });
    }
    setTeacherBusy(false);
  };

  // A quiet offer of help if the learner has gone silent after the character finished.
  const last = turns[turns.length - 1];
  useEffect(() => {
    if (last.who !== "them" || last.streaming || speaking || mic.listening || draft) return;
    const t = setTimeout(() => setNudge(true), NUDGE_AFTER);
    return () => clearTimeout(t);
  }, [last, speaking, mic.listening, draft]);

  const openTeacher = (noteFor?: number) => {
    setTeacherOpen(true);
    setUnread(0);
    if (noteFor === undefined) return;
    const note = notes.find((n) => n.kind === "review" && n.turnId === noteFor);
    if (note) setTimeout(() => document.getElementById(`note-${note.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 60);
  };

  const use = (text: string) => {
    setDraft(text);
    setDraftSpoken(false);
    if (matchMedia("(max-width: 999px)").matches) setTeacherOpen(false);
    input.current?.focus();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mic.listening) mic.cancel();
    send(draft, draftSpoken);
  };
  // Enter confirms a pinyin keyboard's suggestion. It mustn't also send the message.
  const guardIme = (e: KeyboardEvent) => {
    if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault();
  };

  const talking = turns.find((t) => speaking === `turn-${t.id}`)?.by;
  const mood = (id: string): Mood => talking === id ? "speaking" : talking ? "idle" : mic.listening ? "listening" : waiting ? "thinking" : "idle";
  const mine = turns.filter((t) => t.who === "you");
  const corrections = mine.filter((t) => t.review && t.review.verdict !== "good" && t.review.corrected);

  const restart = () => {
    summary.current?.close();
    abort.current.abort();
    abort.current = new AbortController();
    mic.cancel();
    script.current = { beat: 0, misses: 0 };
    setTurns(opening);
    setNotes([]);
    setGoals([]);
    setDraft("");
    setError("");
    setWaiting(false);
    setTeacherBusy(false);
    setUnread(0);
    hush();
    opening.forEach(sayNext);
  };

  return (
    <main className={teacherOpen ? "room with-teacher" : "room"}>
      <div className="stage frame">
        <div className="mat">
          <Scene id={scenario.id} />
          <div className={cast.length > 1 ? "person group" : "person"}>
            {cast.map((c) => (
              <div className="figure" key={c.id}>
                <Bubble id={c.id} mood={mood(c.id)} loudness={loudness} />
                <p className="nameplate"><b>{c.name}</b><span>{c.role}</span></p>
              </div>
            ))}
          </div>
          <section className="card" aria-label="Conversation">
            <div className="card-in">
              <header>
                <h1>{scenario.title} <span lang="zh-CN" className="zh">{scenario.zh}</span></h1>
                <button type="button" className="plain caps small" onClick={() => { hush(); summary.current?.showModal(); }}>Finish</button>
              </header>
              <div className="log" ref={log} aria-live="polite">
                {turns.map((t) => (
                  <div key={t.id} className={`turn ${t.who}`}>
                    <p className="speaker">{t.who === "them" ? nameOf(t.by) : "You"}</p>
                    <div className="line">
                      <p><Zh text={t.zh} pinyin={settings.pinyin && !(t.streaming && !t.en)} /></p>
                      <PlayButton
                        playing={speaking === `turn-${t.id}`}
                        onClick={() => (t.who === "them" ? play(`turn-${t.id}`, t.zh, t.by ?? scenario.id) : play(`t-you-${t.id}`, t.zh, "teacher"))}
                        label={`Hear ${t.zh}`}
                      />
                    </div>
                    {t.who === "them" && settings.english && t.en && <p className="en">{t.en}</p>}
                    {t.review && (t.review.verdict === "good" ? (
                      <p className="mark-good">✓ Good</p>
                    ) : (
                      <button type="button" className="mark-note" onClick={() => openTeacher(t.id)}>Teacher's note</button>
                    ))}
                  </div>
                ))}
                {waiting && <p className="dots" aria-label={`${cast.map((c) => c.name).join(" and ")} ${cast.length > 1 ? "are" : "is"} answering`}><i /><i /><i /></p>}
                {error && (
                  <p className="problem">{error} <button type="button" onClick={() => void reply(now.current.turns)}>Try again</button></p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      <form className="composer" onSubmit={submit}>
        <button type="button" className={mic.listening ? "pill mic on" : "pill mic"} onClick={toggleMic} disabled={busy} aria-pressed={mic.listening}>
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><rect x="7" y="2" width="6" height="10" rx="3" /><path d="M4 9.5a6 6 0 0 0 12 0M10 15.5V18" /></svg>
          {mic.listening ? "Done" : "Speak"}
        </button>
        <label className="sr" htmlFor="say">Your line</label>
        <input
          id="say" ref={input} value={draft} maxLength={300} autoComplete="off" onKeyDown={guardIme}
          onChange={(e) => { setDraft(e.target.value); setDraftSpoken(false); }}
          placeholder={mic.listening ? "Listening…" : "Or type in Chinese"}
        />
        {scenario.menu && <button type="button" className="pill light" onClick={() => setMenuOpen(true)}>Menu</button>}
        <button className="pill light" disabled={busy || !draft.trim()}>Send</button>
        {!teacherOpen && (
          <button type="button" className={nudge ? "pill light call hint" : "pill light call"} onClick={() => openTeacher()}>
            Teacher{unread > 0 && <b aria-label={`${unread} new notes`}>{unread}</b>}
          </button>
        )}
        {(mic.problem || voiceProblem) && (
          <p className="problem" role="status">
            {mic.problem || voiceProblem}
          </p>
        )}
      </form>

      {teacherOpen && (
        <TeacherPanel
          scenario={scenario} notes={notes} goals={goals} live={live === true} busy={teacherBusy} nudge={nudge}
          pinyin={settings.pinyin} speaking={speaking} loudness={loudness}
          onSpeak={(key, text) => play(key, text, "teacher")}
          onUse={use} onSuggest={() => void suggest()} onAsk={(q) => void ask(q)}
          onClose={() => { setTeacherOpen(false); setUnread(0); }}
        />
      )}

      {scenario.menu && (
        <MenuSheet
          menu={scenario.menu} open={menuOpen} draft={draft} pinyin={settings.pinyin} speaking={speaking}
          onSpeak={(key, text) => play(key, text, "teacher", false)}
          onDraft={(text) => { setDraft(text); setDraftSpoken(false); }}
          onClose={() => { setMenuOpen(false); input.current?.focus(); }}
        />
      )}

      <dialog ref={summary} className="sheet index" aria-labelledby="summary-title">
        <div className="index-in">
          <h2 id="summary-title">{goals.length === scenario.goals.length ? "Every goal met" : "How it went"}</h2>
          <p>You said {mine.length} {mine.length === 1 ? "line" : "lines"} and met {goals.length} of {scenario.goals.length} goals.</p>
          <ul className="goal-list">
            {scenario.goals.map((g, i) => (
              <li key={g.en} className={goals.includes(i) ? "done" : ""}><i aria-hidden="true" />{g.en} <span lang="zh-CN" className="zh">{g.zh}</span></li>
            ))}
          </ul>
          {corrections.length > 0 && (
            <>
              <h3>Lines to practise</h3>
              {corrections.map((t) => (
                <div className="phrase" key={t.id}>
                  <PlayButton playing={speaking === `t-s-${t.id}`} onClick={() => play(`t-s-${t.id}`, t.review!.corrected, "teacher")} label={`Hear ${t.review!.corrected}`} />
                  <div><Zh text={t.review!.corrected} pinyin={settings.pinyin} /><small>{t.review!.note}</small></div>
                </div>
              ))}
            </>
          )}
          <div className="actions">
            <button type="button" className="pill" onClick={() => summary.current?.close()}>Keep talking</button>
            <button type="button" className="pill light" onClick={restart}>Start over</button>
            <a className="pill light" href="#/">All rooms</a>
          </div>
        </div>
      </dialog>
    </main>
  );
}
