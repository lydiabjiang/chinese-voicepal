import { useCallback, useEffect, useRef, useState } from "react";
import { LEVELS, SCENARIOS, scenarioById, speakersOf } from "../shared/scenarios.ts";
import { Room } from "./components/Room.tsx";
import { Wall } from "./components/Wall.tsx";
import { fetchLive } from "./lib/api.ts";
import { CREDITS } from "./lib/credits.ts";
import { useProgress, useRoom, useSettings, type Settings } from "./lib/store.ts";

export function App() {
  const roomId = useRoom();
  const scenario = roomId ? scenarioById(roomId) : undefined;
  const [settings, update] = useSettings();
  const [progress, record] = useProgress();
  const [live, setLive] = useState<boolean | null>(null);
  const index = useRef<HTMLDialogElement>(null);
  const credits = useRef<HTMLDialogElement>(null);

  const check = useCallback(() => void fetchLive().then(setLive), []);
  useEffect(check, [check]);
  useEffect(() => {
    if (live) return;
    addEventListener("focus", check);
    return () => removeEventListener("focus", check);
  }, [live, check]);

  useEffect(() => {
    document.title = scenario ? `${scenario.zh} ${scenario.title} · VoicePal` : "VoicePal 语伴 · Practise Mandarin in real situations";
    index.current?.close();
    credits.current?.close();
  }, [scenario]);

  const met = SCENARIOS.reduce((n, s) => n + (progress[s.id]?.length ?? 0), 0);
  const total = SCENARIOS.reduce((n, s) => n + s.goals.length, 0);

  return (
    <div className="shell">
      <header className="bar top">
        <div className="bar-left">
          {scenario ? (
            <a className="caps" href="#/">← All rooms</a>
          ) : (
            <button className="caps plain" onClick={() => index.current?.showModal()}>Room list</button>
          )}
        </div>
        <a className="mark" href="#/" aria-label="VoicePal, home"><span lang="zh-CN">语</span></a>
        <div className="bar-right">
          <button className="caps plain status" popoverTarget="connection">
            <i className={live ? "dot on" : "dot"} aria-hidden="true" />
            <span className="wide">{live === null ? "Connecting" : live ? "Open conversation" : "Scripted practice"}</span>
            <span className="narrow">{live ? "Open" : "Scripted"}</span>
          </button>
          <button className="pill" popoverTarget="settings">Settings</button>
        </div>
      </header>

      {scenario ? (
        <Room key={scenario.id} scenario={scenario} settings={settings} live={live} onGoals={record} />
      ) : (
        <Wall progress={progress} />
      )}

      {!scenario && (
        <footer className="bar bottom">
          <span className="caps small">Drag or scroll to look around</span>
          <button className="caps small plain" onClick={() => credits.current?.showModal()}>Picture credits</button>
          <span className="caps small">{met} of {total} goals met</span>
        </footer>
      )}

      <SettingsPanel settings={settings} update={update} />
      <div id="connection" popover="auto" className="sheet">
        {live ? (
          <>
            <h2>Open conversation</h2>
            <p>Gemini is playing every character, and Teacher Lin can answer anything you ask. Say whatever you like.</p>
          </>
        ) : (
          <>
            <h2>Scripted practice</h2>
            <p>Gemini isn't connected, so each room follows a short written scene and Teacher Lin only catches common mistakes.</p>
            <p>For open conversation, add a <code>GEMINI_API_KEY</code> to <code>.env</code> and restart. The README has the steps.</p>
            <button className="pill" onClick={check}>Check again</button>
          </>
        )}
      </div>

      <dialog ref={index} className="sheet index" aria-labelledby="index-title" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="index-in">
          <h2 id="index-title">Room list</h2>
          <ul>
            {SCENARIOS.map((s) => (
              <li key={s.id}>
                <a href={`#/room/${s.id}`}>
                  <span lang="zh-CN" className="zh">{s.zh}</span>
                  <span className="serif">{s.title}</span>
                  <span className="muted">{s.others ? speakersOf(s).map((c) => c.name).join(" and ") : `${s.character.name}, ${s.character.role.toLowerCase()}`}</span>
                </a>
              </li>
            ))}
          </ul>
          <button className="pill" onClick={() => index.current?.close()}>Close</button>
        </div>
      </dialog>

      <dialog ref={credits} className="sheet index" aria-labelledby="credits-title" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="index-in">
          <h2 id="credits-title">Picture credits</h2>
          <p>The people are AI-generated and don’t exist. So are the painted cut-outs, such as the birdcage and the tangerines, and most of the rooms, from the office and the plane to the gym and the burger counter. The pictures below have been cropped, recoloured or cut out for VoicePal. Edited versions of the CC BY-SA photographs are shared under the same licences.</p>
          <ul className="credits">
            {CREDITS.map((c) => (
              <li key={c.page}>
                <a href={c.page} target="_blank" rel="noreferrer">{c.title}</a>
                <small>{c.by && `${c.by}, `}{c.from}. <a href={c.licenceUrl} target="_blank" rel="noreferrer">{c.licence}</a></small>
              </li>
            ))}
          </ul>
          <button className="pill" onClick={() => credits.current?.close()}>Close</button>
        </div>
      </dialog>
    </div>
  );
}

const TOGGLES: { key: Exclude<keyof Settings, "level">; label: string; about: string }[] = [
  { key: "pinyin", label: "Pinyin", about: "Shown above the characters" },
  { key: "english", label: "English", about: "Translation under each line" },
  { key: "voice", label: "Read aloud", about: "Characters speak their lines" },
  { key: "slow", label: "Slower speech", about: "For catching every tone" },
  { key: "autoSend", label: "Send when I stop speaking", about: "Turn off to check what was heard first" },
];

function SettingsPanel({ settings, update }: { settings: Settings; update: (p: Partial<Settings>) => void }) {
  return (
    <div id="settings" popover="auto" className="sheet">
      <h2>Settings</h2>
      <fieldset>
        <legend>Your level</legend>
        {LEVELS.map((l) => (
          <label key={l.id} className="choice">
            <input type="radio" name="level" checked={settings.level === l.id} onChange={() => update({ level: l.id })} />
            <span>{l.label}<small>{l.about}</small></span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Display and sound</legend>
        {TOGGLES.map((t) => (
          <label key={t.key} className="choice">
            <input type="checkbox" checked={settings[t.key]} onChange={(e) => update({ [t.key]: e.target.checked })} />
            <span>{t.label}<small>{t.about}</small></span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
