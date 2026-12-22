import { memo } from "react";
import { annotate } from "../lib/pinyin.ts";

/** Chinese text with optional pinyin above each character. */
export const Zh = memo(function Zh({ text, pinyin: show }: { text: string; pinyin: boolean }) {
  if (!show) return <span lang="zh-CN" className="zh">{text}</span>;
  return (
    <span lang="zh-CN" className="zh has-pinyin">
      {annotate(text).map((c, i) =>
        c.pinyin ? <ruby key={i}>{c.char}<rt>{c.pinyin}</rt></ruby> : <span key={i}>{c.char}</span>,
      )}
    </span>
  );
});

export function PlayButton({ playing, onClick, label }: { playing: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" className={playing ? "play playing" : "play"} onClick={onClick} aria-label={label} title={label}>
      <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 8v4h3l4 3.5v-11L6 8z" /><path className="wave" d="M13 7.5q1.8 2.5 0 5M15.6 5.5q3.4 4.5 0 9" />
      </svg>
    </button>
  );
}
