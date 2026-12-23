import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { SCENARIOS } from "../../shared/scenarios.ts";
import type { Progress } from "../lib/store.ts";
import { Scene } from "./Scene.tsx";

type Box = [x: number, y: number, w: number, h: number];
const at = ([x, y, w, h]: Box): CSSProperties => ({ left: x, top: y, width: w, height: h });

/** Where each room hangs on the wall, and which part of its picture shows. */
const HANG: Record<string, { box: Box; view: string }> = {
  market: { box: [90, 90, 480, 640], view: "240 30 560 747" },
  cafe: { box: [540, 420, 380, 420], view: "60 20 760 778" },
  hotpot: { box: [2000, 120, 600, 480], view: "150 100 879 700" },
  pharmacy: { box: [2540, 370, 400, 560], view: "330 0 592 800" },
  street: { box: [90, 1070, 640, 500], view: "120 60 933 740" },
  party: { box: [1370, 1310, 560, 450], view: "180 60 892 720" },
  relatives: { box: [620, 1660, 560, 440], view: "100 60 942 740" },
  taxi: { box: [2550, 1290, 420, 540], view: "120 20 690 780" },
  checkout: { box: [110, 2300, 560, 440], view: "0 0 1018 800" },
  office: { box: [640, 2430, 420, 540], view: "400 0 622 800" },
  plane: { box: [1440, 2270, 600, 470], view: "180 0 1020 800" },
  friend: { box: [2400, 2340, 560, 460], view: "226 0 974 800" },
  dinner: { box: [90, 3120, 640, 500], view: "90 20 998 780" },
  restaurant: { box: [690, 3270, 440, 560], view: "130 0 628 800" },
  american: { box: [1440, 2960, 600, 470], view: "90 0 1021 800" },
  bump: { box: [1990, 3230, 400, 520], view: "520 100 540 700" },
  fastfood: { box: [2580, 3110, 420, 540], view: "490 180 482 620" },
  gym: { box: [1180, 3890, 580, 450], view: "0 40 980 760" },
  trip: { box: [160, 4060, 600, 470], view: "90 0 1021 800" },
  dogs: { box: [2260, 4000, 640, 500], view: "150 0 1024 800" },
};

/** Small frames of old cloth, and one hutong gate, hung between the rooms. */
const SWATCHES: { art: string; box: Box }[] = [
  { art: "silk-dragons", box: [560, 290, 280, 140] },
  { art: "gate", box: [690, 1210, 240, 330] },
  { art: "silk-tigers", box: [390, 1750, 260, 210] },
  { art: "silk-badge", box: [2350, 590, 210, 190] },
];
type Cutout = {
  art: string;
  box: Box;
  /** How far it drifts as the wall moves. Higher looks nearer, and below zero looks farther away. */
  depth: number;
  /** A slow movement of its own. Only a few things have one. */
  motion?: "flutter" | "swim" | "glide" | "swing";
  /** On a phone, it sits just below this room. */
  below?: string;
};

/* The wall is a few tight groups with open space between them. Each group has one large frame, smaller
 * ones touching it, and painted things growing out from behind. Avoid spacing everything evenly. */

/** Mostly hidden by a frame, so these can be large. */
const BEHIND: Cutout[] = [
  { art: "tangerines", box: [130, 600, 315, 324], depth: 0.03, below: "market" },
  { art: "coffee", box: [770, 590, 380, 243], depth: 0.03 },
  { art: "chilli", box: [2070, 530, 215, 317], depth: 0.03, motion: "swing", below: "hotpot" },
  { art: "chrysanthemum", box: [2780, 720, 290, 354], depth: 0.03 },
  { art: "persimmon", box: [1085, 1530, 225, 383], depth: 0.03, below: "relatives" },
  { art: "magnolia", box: [1715, 1105, 325, 307], depth: 0.03 },
  { art: "lotus", box: [2850, 1600, 215, 323], depth: 0.03 },
  { art: "cabbage", box: [170, 2135, 230, 288], depth: 0.03, below: "checkout" },
  { art: "ginkgo", box: [985, 2500, 245, 365], depth: 0.03, below: "office" },
  { art: "peach", box: [1880, 2815, 340, 253], depth: 0.03, below: "american" },
  { art: "noodles", box: [1030, 3640, 300, 233], depth: 0.03, below: "restaurant" },
  { art: "umbrella", box: [2275, 3595, 320, 271], depth: 0.03, below: "bump" },
  { art: "sparrows", box: [640, 3915, 310, 244], depth: 0.03 },
];
/** Few and small, except the vase, which stands alone. */
const IN_FRONT: Cutout[] = [
  { art: "crane", box: [2690, 120, 290, 150], depth: 0.06, motion: "glide" },
  { art: "birdcage", box: [750, 975, 125, 228], depth: 0.02, motion: "swing", below: "street" },
  { art: "swallowtail", box: [1665, 735, 110, 86], depth: 0.07, motion: "flutter", below: "party" },
  { art: "teapot", box: [480, 1935, 165, 151], depth: 0.02 },
  { art: "goldfish", box: [1590, 1900, 180, 114], depth: 0.06, motion: "swim" },
  { art: "moth", box: [1328, 1268, 84, 85], depth: 0.07, motion: "flutter", below: "taxi" },
  { art: "kite", box: [1890, 2110, 245, 200], depth: 0.05, motion: "glide", below: "plane" },
  { art: "steamer", box: [2820, 2690, 225, 183], depth: 0.02, below: "friend" },
  { art: "vase", box: [2130, 1610, 290, 397], depth: 0.02 },
  { art: "lantern", box: [400, 2850, 125, 241], depth: 0.02, motion: "swing", below: "dinner" },
  { art: "dog", box: [1950, 4290, 270, 202], depth: 0.02, below: "dogs" },
  { art: "suitcase", box: [785, 4375, 245, 161], depth: 0.02, below: "trip" },
];

/** A room's place in the single column shown on a phone. */
const order = (id: string) => (SCENARIOS.findIndex((s) => s.id === id) + 1) * 2;

/** What each one is called, shown when you point at it. */
const WORDS: Record<string, [zh: string, pinyin: string, en: string]> = {
  tangerines: ["橘子", "júzi", "tangerine"],
  coffee: ["咖啡", "kāfēi", "coffee"],
  chilli: ["辣椒", "làjiāo", "chilli"],
  chrysanthemum: ["菊花", "júhuā", "chrysanthemum"],
  persimmon: ["柿子", "shìzi", "persimmon"],
  magnolia: ["玉兰", "yùlán", "magnolia"],
  lotus: ["荷花", "héhuā", "lotus"],
  crane: ["仙鹤", "xiānhè", "crane"],
  birdcage: ["鸟笼", "niǎolóng", "birdcage"],
  swallowtail: ["蝴蝶", "húdié", "butterfly"],
  moth: ["翅膀", "chìbǎng", "wings"],
  teapot: ["茶壶", "cháhú", "teapot"],
  goldfish: ["金鱼", "jīnyú", "goldfish"],
  cabbage: ["白菜", "báicài", "Chinese cabbage"],
  ginkgo: ["银杏", "yínxìng", "ginkgo"],
  kite: ["风筝", "fēngzheng", "kite"],
  steamer: ["小笼包", "xiǎolóngbāo", "soup dumplings"],
  vase: ["花瓶", "huāpíng", "vase"],
  peach: ["桃子", "táozi", "peach"],
  noodles: ["牛肉面", "niúròu miàn", "beef noodles"],
  umbrella: ["雨伞", "yǔsǎn", "umbrella"],
  sparrows: ["麻雀", "máquè", "sparrows"],
  lantern: ["灯笼", "dēnglong", "lantern"],
  dog: ["小狗", "xiǎogǒu", "little dog"],
  suitcase: ["行李箱", "xínglixiāng", "suitcase"],
};

/** What each one does when you point at it. Anything not listed rustles. */
const flit: Keyframe[] = [
  { translate: "0 0", rotate: "0deg" }, { translate: "46px -64px", rotate: "18deg" }, { translate: "-22px -128px", rotate: "-16deg" },
  { translate: "-74px -62px", rotate: "-24deg" }, { translate: "-20px -20px", rotate: "8deg" }, { translate: "0 0", rotate: "0deg" },
];
const sway = (deg: number): Keyframe[] => [0, 1, -0.75, 0.5, -0.3, 0.12, 0].map((k) => ({ rotate: `${k * deg}deg` }));
const TRICKS: Record<string, { frames: Keyframe[]; ms: number; origin?: string }> = {
  swallowtail: { frames: flit, ms: 2800 },
  moth: { frames: flit, ms: 2500 },
  goldfish: { frames: [{ translate: "0 0" }, { translate: "18px 3px", offset: 0.12 }, { translate: "-130px -14px", rotate: "3deg", offset: 0.42 }, { translate: "-120px 4px", offset: 0.6 }, { translate: "0 0" }], ms: 3200 },
  crane: { frames: [{ translate: "0 0" }, { translate: "-58px -34px", rotate: "5deg" }, { translate: "0 0" }], ms: 3000 },
  kite: { frames: [{ translate: "0 0", rotate: "0deg" }, { translate: "26px -44px", rotate: "7deg" }, { translate: "-20px -58px", rotate: "-8deg" }, { translate: "0 0", rotate: "0deg" }], ms: 3200 },
  birdcage: { frames: sway(9), ms: 2600, origin: "50% 0" },
  chilli: { frames: sway(7), ms: 2400, origin: "50% 0" },
  lantern: { frames: sway(8), ms: 2600, origin: "50% 0" },
  dog: { frames: [{ translate: "0 0" }, { translate: "-8px -26px", rotate: "-4deg" }, { translate: "-14px 0" }, { translate: "-8px -18px", rotate: "3deg" }, { translate: "0 0" }], ms: 1300, origin: "50% 90%" },
  teapot: { frames: [{ rotate: "0deg" }, { rotate: "-15deg", offset: 0.35 }, { rotate: "-15deg", offset: 0.6 }, { rotate: "0deg" }], ms: 1900, origin: "60% 80%" },
};
const RUSTLE = { frames: sway(2.6), ms: 1700, origin: "50% 90%" };

function perform(art: string, button: HTMLElement) {
  const toy = button.firstElementChild as HTMLElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || toy.getAnimations().length) return;
  const { frames, ms, origin = "50% 50%" } = TRICKS[art] ?? RUSTLE;
  toy.style.transformOrigin = origin;
  toy.animate(frames, { duration: ms, easing: "ease-in-out" });
}

type Word = { art: string; x: number; y: number; under: boolean };
type Show = (art: string, button: HTMLElement, at?: { clientX: number; clientY: number }) => void;

function Cutouts({ all, behind, show, hide }: { all: Cutout[]; behind?: boolean; show: Show; hide: () => void }) {
  return all.map(({ art, box, depth, motion, below }) => (
    <button
      key={art}
      type="button"
      className={`hang deco cutout${behind ? " behind" : ""}${below ? " on-phone" : ""}${below && order(below) % 4 === 0 ? " left" : ""}`}
      data-depth={depth}
      style={{ ...at(box), order: below ? order(below) + 1 : undefined }}
      aria-label={`${WORDS[art][2]}: ${WORDS[art][0]}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && !e.buttons && show(art, e.currentTarget, e)}
      onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && show(art, e.currentTarget)}
      onBlur={hide}
      onKeyDown={(e) => e.key === "Escape" && hide()}
      // The end of a drag also arrives as a click, already cancelled by the wall.
      onClick={(e) => !e.defaultPrevented && show(art, e.currentTarget, e.detail ? e : undefined)}
    >
      <span className="toy"><img className={motion} src={`/art/${art}.webp`} alt="" draggable={false} /></span>
    </button>
  ));
}

export function Wall({ progress }: { progress: Progress }) {
  const view = useRef<HTMLElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const [word, setWord] = useState<Word | null>(null);
  const timer = useRef(0);

  const hide = () => {
    clearTimeout(timer.current);
    setWord(null);
  };
  const show: Show = (art, button, point) => {
    perform(art, button);
    const v = view.current!;
    const wall = v.getBoundingClientRect();
    const plane = v.firstElementChild!.getBoundingClientRect();
    const b = button.getBoundingClientRect();
    const x = point?.clientX ?? b.left + b.width / 2;
    const y = point?.clientY ?? b.top + b.height / 2;
    const half = 100;
    setWord({ art, x: Math.min(Math.max(x, wall.left + half), wall.right - half) - plane.left, y: y - plane.top, under: y - wall.top < 120 });
    clearTimeout(timer.current);
    // There's no pointer to move away on a touch screen.
    if (matchMedia("(hover: none)").matches) timer.current = window.setTimeout(hide, 3500);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // A frame's border is drawn the first time it comes into view. Its picture is always there.
  useEffect(() => {
    const v = view.current!;
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        (e.target as HTMLElement).dataset.seen = "";
        seen.unobserve(e.target);
      }
    }, { root: v, rootMargin: "-10%" });
    for (const el of v.querySelectorAll<HTMLElement>(".frame")) seen.observe(el);
    return () => seen.disconnect();
  }, []);

  // Start with the invitation in the middle of the screen.
  useLayoutEffect(() => {
    const v = view.current!;
    const el = intro.current!;
    v.scrollLeft = el.offsetLeft + el.offsetWidth / 2 - v.clientWidth / 2;
    v.scrollTop = Math.max(0, el.offsetTop + el.offsetHeight / 2 - v.clientHeight / 2);
  }, []);

  // Cutouts drift a little more or less than the wall does, and settle just after it stops.
  // They also lean very slightly away from the mouse.
  useLayoutEffect(() => {
    const v = view.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let items: { el: HTMLElement; depth: number; x: number; y: number }[] = [];
    let x = v.scrollLeft;
    let y = v.scrollTop;
    let frame = 0;
    const mouse = { x: 0, y: 0 };
    let leanX = 0;
    let leanY = 0;
    const place = () => {
      const cx = x + v.clientWidth / 2;
      const cy = y + v.clientHeight / 2;
      for (const i of items) i.el.style.transform = `translate3d(${((i.x - cx - leanX) * i.depth).toFixed(1)}px, ${((i.y - cy - leanY) * i.depth).toFixed(1)}px, 0)`;
    };
    const step = () => {
      const dx = v.scrollLeft - x;
      const dy = v.scrollTop - y;
      const mx = mouse.x - leanX;
      const my = mouse.y - leanY;
      const near = Math.abs(dx) + Math.abs(dy) + Math.abs(mx) + Math.abs(my) < 0.5;
      const ease = near ? 1 : 0.12;
      x += dx * ease;
      y += dy * ease;
      leanX += mx * ease * 0.5;
      leanY += my * ease * 0.5;
      place();
      frame = near ? 0 : requestAnimationFrame(step);
    };
    const move = () => {
      frame ||= requestAnimationFrame(step);
    };
    const lean = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons) return;
      mouse.x = (e.clientX / innerWidth - 0.5) * 320;
      mouse.y = (e.clientY / innerHeight - 0.5) * 220;
      move();
    };
    const measure = () => {
      items = [...v.querySelectorAll<HTMLElement>("[data-depth]")].map((el) => ({
        el, depth: Number(el.dataset.depth), x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2,
      }));
      place();
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(v);
    resized.observe(v.firstElementChild!);
    v.addEventListener("scroll", move, { passive: true });
    v.addEventListener("pointermove", lean);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      v.removeEventListener("scroll", move);
      v.removeEventListener("pointermove", lean);
    };
  }, []);

  // Mouse users can drag the wall. Touch and trackpads already scroll it natively.
  useEffect(() => {
    const v = view.current!;
    let drag: { x: number; y: number; left: number; top: number } | null = null;
    let moved = false;
    let vx = 0;
    let vy = 0;
    let frame = 0;
    const down = (e: PointerEvent) => {
      moved = false;
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      cancelAnimationFrame(frame);
      drag = { x: e.clientX, y: e.clientY, left: v.scrollLeft, top: v.scrollTop };
      vx = vy = 0;
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      v.classList.add("dragging");
      vx = e.movementX;
      vy = e.movementY;
      v.scrollLeft = drag.left - dx;
      v.scrollTop = drag.top - dy;
    };
    const glide = () => {
      vx *= 0.93;
      vy *= 0.93;
      if (Math.hypot(vx, vy) < 0.4) return;
      v.scrollLeft -= vx;
      v.scrollTop -= vy;
      frame = requestAnimationFrame(glide);
    };
    const up = () => {
      if (!drag) return;
      drag = null;
      v.classList.remove("dragging");
      if (moved && !matchMedia("(prefers-reduced-motion: reduce)").matches) glide();
    };
    const click = (e: MouseEvent) => {
      if (moved) e.preventDefault();
      moved = false;
    };
    const wheel = () => cancelAnimationFrame(frame);
    v.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    v.addEventListener("click", click, true);
    v.addEventListener("wheel", wheel, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      v.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      v.removeEventListener("click", click, true);
      v.removeEventListener("wheel", wheel);
    };
  }, []);

  return (
    <main className="wall" ref={view}>
      <div className="plane">
        {SWATCHES.map(({ art, box }) => (
          <div key={art} className="hang frame deco" style={at(box)}><div className="mat"><img src={`/art/${art}.webp`} alt="" draggable={false} /></div></div>
        ))}

        <div className="hang frame intro" ref={intro} style={at([1200, 110, 520, 680])}>
          <div className="mat">
            <img className="intro-birds" src="/art/birds.webp" alt="" draggable={false} />
            <p className="intro-name"><span lang="zh-CN" className="zh">语伴</span> VoicePal</p>
            <h1>Step inside. Start talking.</h1>
            <p className="intro-text">Each room holds a situation and someone to talk to. Speak Mandarin with them, and Teacher Lin will help you from the side.</p>
            <a className="pill" href="#/room/cafe">Order a coffee</a>
          </div>
        </div>

        {SCENARIOS.map((s) => {
          const { box, view: v } = HANG[s.id];
          const met = progress[s.id]?.length ?? 0;
          return (
            <a key={s.id} href={`#/room/${s.id}`} draggable={false} className={`hang frame room-link${box[2] > 500 ? " side" : ""}`} style={{ ...at(box), order: order(s.id) }}>
              <div className="mat">
                <Scene id={s.id} viewBox={v} />
                <div className="plaque"><div>
                  <span lang="zh-CN" className="zh">{s.zh}</span>
                  <h2>{s.title}</h2>
                  <p>{s.invite}</p>
                  {met > 0 && <p className="met">{met} of {s.goals.length} goals met</p>}
                </div></div>
              </div>
            </a>
          );
        })}

        <div className="hang frame teacher-tile" style={at([2060, 1090, 540, 400])}>
          <div className="mat">
            <img src="/art/brushes.webp" alt="" draggable={false} />
            <div>
              <p lang="zh-CN" className="zh">林老师</p>
              <h2>Teacher Lin sits beside you</h2>
              <p>Ask her for the right words at any moment. When you slip, she leaves a note in the margin and lets the conversation run on.</p>
            </div>
          </div>
        </div>

        <blockquote className="hang saying" style={at([1130, 920, 560, 230])}>
          <p lang="zh-CN" className="zh">不怕慢，只怕站。</p>
          <p>Don't fear going slowly. Fear only standing still.</p>
        </blockquote>

        <Cutouts all={BEHIND} behind show={show} hide={hide} />
        <Cutouts all={IN_FRONT} show={show} hide={hide} />
        {word && (
          <div key={word.art} className={word.under ? "word under" : "word"} style={{ left: word.x, top: word.y }} aria-hidden="true">
            <span lang="zh-CN" className="zh">{WORDS[word.art][0]}</span>
            <small><b>{WORDS[word.art][1]}</b>{WORDS[word.art][2]}</small>
          </div>
        )}
      </div>
    </main>
  );
}
