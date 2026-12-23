import { useEffect, useRef } from "react";

export type Mood = "idle" | "listening" | "thinking" | "speaking";

/** Portraits present in public/people, as <id>.jpg. Anyone else shows their surname on silk. */
const PORTRAITS = new Set(["market", "cafe", "relatives", "party", "street", "hotpot", "taxi", "pharmacy", "office", "plane", "friend", "checkout", "gym", "dogs", "dinner", "ajie", "restaurant", "fastfood", "american", "bump", "trip", "teacher"]);
const SURNAMES: Record<string, string> = { market: "王", cafe: "安", relatives: "姑", party: "陈", street: "张", hotpot: "刘", taxi: "赵", pharmacy: "孙", office: "周", plane: "方", friend: "高", checkout: "吴", gym: "韩", dogs: "何", dinner: "佳", ajie: "杰", restaurant: "梅", fastfood: "孟", american: "罗", bump: "丁", trip: "苏", teacher: "林" };

const BARS = 84;
const INNER = 76;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Radial bars around the portrait. `level` is loudness from 0 to 1. */
function bars(level: number, t: number) {
  let d = "";
  for (let i = 0; i < BARS; i++) {
    const a = (i / BARS) * Math.PI * 2 - Math.PI / 2;
    // Mirrored left to right, so the wave reads as one voice and not as noise.
    const k = Math.abs(((i / BARS) * 2 + 1) % 2 - 1) * 9;
    const shape = 0.5 + 0.28 * Math.sin(k * 1.9 + t * 7.1) + 0.22 * Math.sin(k * 4.3 - t * 10.7);
    const r = INNER + 1.5 + level * 21 * shape;
    const x = Math.cos(a);
    const y = Math.sin(a);
    d += `M${(x * INNER).toFixed(2)},${(y * INNER).toFixed(2)}L${(x * r).toFixed(2)},${(y * r).toFixed(2)}`;
  }
  return d;
}

/**
 * A person as a round portrait, with sound waves around it while they talk.
 * `loudness` gives the voice's volume right now, from 0 to 1.
 */
export function Bubble({ id, mood, loudness }: { id: string; mood: Mood; loudness: () => number }) {
  const wave = useRef<SVGPathElement>(null);
  const level = useRef(0);

  useEffect(() => {
    const path = wave.current!;
    const speaking = mood === "speaking";
    if (still()) {
      path.setAttribute("d", bars(speaking ? 0.6 : 0, 0));
      return;
    }
    let frame = 0;
    const tick = (ms: number) => {
      const t = ms / 1000;
      const target = speaking ? loudness() : 0;
      // Rise fast and fall slowly, as a voice does.
      level.current += (target - level.current) * (target > level.current ? 0.4 : 0.14);
      path.setAttribute("d", bars(level.current, t));
      if (speaking || level.current > 0.005) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mood, loudness]);

  return (
    <div className={`bubble is-${mood}`} aria-hidden="true">
      <svg viewBox="-100 -100 200 200"><circle className="halo" r={INNER} /><path ref={wave} /></svg>
      <div className="face">
        {PORTRAITS.has(id) ? <img src={`/people/${id}.jpg`} alt="" draggable={false} /> : <span lang="zh-CN">{SURNAMES[id]}</span>}
      </div>
    </div>
  );
}
