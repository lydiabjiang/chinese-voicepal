import { useEffect, useRef } from "react";
import type { Dish, Menu } from "../../shared/menus.ts";
import { PlayButton, Zh } from "./Zh.tsx";

type Props = {
  menu: Menu;
  open: boolean;
  /** The learner's unsent line, which dishes are added to. */
  draft: string;
  pinyin: boolean;
  speaking: string | null;
  onSpeak: (key: string, text: string) => void;
  onDraft: (text: string) => void;
  onClose: () => void;
};

/** Adds one more thing to the learner's line: 我要一份…，再来一份… */
export function addToOrder(draft: string, order: string) {
  const line = draft.trim().replace(/[。，！？,.!?\s]+$/, "");
  return line ? `${line}，再来${order}` : `我要${order}`;
}

export function MenuSheet({ menu, open, draft, pinyin, speaking, onSpeak, onDraft, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  const add = (order: string) => onDraft(addToOrder(draft, order));
  const row = (d: Dish) => (
    <li key={d.zh}>
      <PlayButton playing={speaking === `t-menu-${d.zh}`} onClick={() => onSpeak(`t-menu-${d.zh}`, d.zh)} label={`Hear ${d.zh}`} />
      <div className="dish">
        <Zh text={d.zh} pinyin={pinyin} />
        <small>{d.en}{d.about && `. ${d.about}`}</small>
      </div>
      {d.spicy && <span className="heat" role="img" aria-label={["", "A little spicy", "Spicy", "Very spicy"][d.spicy]}>{"●".repeat(d.spicy)}</span>}
      <div className="prices">
        <button type="button" className="use" onClick={() => add(d.order)} aria-label={`Add ${d.en}, ${d.price} yuan`}>¥{d.price}</button>
        {d.set && <button type="button" className="use" onClick={() => add(`${d.order}套餐`)} aria-label={`Add ${d.en} set, ${d.set} yuan`}>Set ¥{d.set}</button>}
      </div>
    </li>
  );

  return (
    <dialog ref={dialog} className="sheet menu" aria-labelledby="menu-title" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="menu-in">
        <header>
          <h2 id="menu-title"><span lang="zh-CN" className="zh">{menu.zh}</span> {menu.en}</h2>
          <p>{menu.note} Tap a price to add it to your line. <span className="heat" aria-hidden="true">●</span> means spicy.</p>
        </header>
        {menu.sections.map((s) => (
          <section key={s.zh}>
            <h3><span lang="zh-CN" className="zh">{s.zh}</span> {s.en}</h3>
            <ul>{s.dishes.map(row)}</ul>
          </section>
        ))}
      </div>
      <footer>
        <p aria-live="polite">{draft ? <span lang="zh-CN" className="zh">{draft}</span> : <span className="muted">Nothing chosen yet</span>}</p>
        {draft && <button type="button" className="plain caps small" onClick={() => onDraft("")}>Clear</button>}
        <button type="button" className="pill" onClick={onClose}>Done</button>
      </footer>
    </dialog>
  );
}
