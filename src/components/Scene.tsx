import { useId, type ReactNode } from "react";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const art = (name: string) => `/art/${name}.webp`;

type Room = {
  photo: string;
  /** Tint over the photograph, to warm or darken it. */
  wash?: string;
  /** Drawn over the photograph. Ids are per-instance: rooms appear more than once on a page. */
  front?: (id: string) => ReactNode;
};

/** The outline of the pot in hotpot.webp, on a 1200 x 675 plate. */
const POT = "M2,345 C8,180 230,82 560,81 C860,82 1190,190 1190,310 C1190,470 900,612 592,611 C330,610 20,520 2,345Z";

const ROOMS: Record<string, Room> = {
  market: { photo: "market" },
  cafe: { photo: "cafe", wash: "#5a3a1c" },
  relatives: { photo: "relatives", wash: "#2a0806" },
  party: { photo: "party" },
  street: { photo: "street", wash: "#4a3418" },
  pharmacy: { photo: "pharmacy" },
  office: { photo: "office" },
  plane: { photo: "plane" },
  friend: { photo: "friend" },
  checkout: { photo: "checkout" },
  gym: { photo: "gym" },
  dogs: { photo: "dogs" },
  dinner: { photo: "dinner" },
  restaurant: { photo: "restaurant" },
  fastfood: { photo: "fastfood" },
  american: { photo: "american" },
  bump: { photo: "bump" },
  trip: { photo: "trip" },
  hotpot: {
    photo: "silk-lions",
    wash: "#1c0a05",
    front: (id) => (
      <>
        <defs>
          <clipPath id={`${id}-pot`}><path d={POT} /></clipPath>
          <linearGradient id={`${id}-table`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5a2f1b" /><stop offset=".12" stopColor="#3a1c10" /><stop offset="1" stopColor="#160a06" /></linearGradient>
          <radialGradient id={`${id}-steam`}><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        </defs>
        <rect y="684" width="1200" height="120" fill={`url(#${id}-table)`} />
        <ellipse cx="668" cy="778" rx="330" ry="34" fill="#080302" opacity=".6" />
        <g transform="translate(360 478) scale(.52)"><g clipPath={`url(#${id}-pot)`}><image href={art("hotpot")} width="1200" height="675" /></g></g>
        {[[520, 540, 90], [650, 500, 120], [790, 530, 96]].map(([x, y, r], i) => <ellipse key={i} className="steam" style={{ animationDelay: `${i * 1.2}s` }} cx={x} cy={y} rx={r * 0.7} ry={r} fill={`url(#${id}-steam)`} />)}
      </>
    ),
  },
  taxi: {
    photo: "taxi",
    front: (id) => (
      <>
        <defs>
          <linearGradient id={`${id}-roof`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#0d0b0b" /><stop offset="1" stopColor="#2c2523" /></linearGradient>
          <linearGradient id={`${id}-seat`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#7d4b34" /><stop offset=".3" stopColor="#58301f" /><stop offset="1" stopColor="#1f0e09" /></linearGradient>
          <clipPath id={`${id}-mirror`}><rect x="452" y="84" width="196" height="52" rx="20" /></clipPath>
        </defs>
        <path d="M0,0 H1200 V800 H1140 C1130,420 1090,150 1010,64 Q600,24 190,64 C110,150 70,420 60,800 H0Z" fill={`url(#${id}-roof)`} />
        <path d="M60,800 C70,420 110,150 190,64 Q600,24 1010,64 C1090,150 1130,420 1140,800" fill="none" stroke="#6d5f58" strokeWidth="2" opacity=".7" />
        <g transform="translate(170 0)">
          <path d="M542,40 H558 V88 H542Z" fill="#191515" />
          <rect x="444" y="76" width="212" height="68" rx="26" fill="#171313" />
          <g clipPath={`url(#${id}-mirror)`}><image href={art("taxi")} x="380" y="-20" width="360" height="240" opacity=".8" /></g>
        </g>
        {[[80, 420], [560, 1070]].map(([a, b]) => (
          <g key={a}>
            <path d={`M${a - 14},810 C${a - 18},704 ${a + 6},644 ${a + 70},632 H${b - 70} C${b - 6},644 ${b + 18},704 ${b + 14},810Z`} fill={`url(#${id}-seat)`} />
            <path d={`M${a + 18},810 C${a + 16},716 ${a + 34},668 ${a + 84},660 H${b - 84} C${b - 34},668 ${b - 16},716 ${b - 18},810`} fill="none" stroke="#e2bd97" strokeWidth="2" strokeDasharray="8 6" opacity=".55" />
            <path d={`M${a + 40},640 Q${(a + b) / 2},628 ${b - 40},640`} fill="none" stroke="#d9a27d" strokeWidth="4" opacity=".4" />
            {range(4).map((i) => <path key={i} d={`M${a + ((b - a) * (i + 1)) / 5},668 V810`} stroke="#120805" strokeWidth="5" opacity=".28" />)}
          </g>
        ))}
      </>
    ),
  },
};

export function Scene({ id, viewBox = "0 0 1200 800" }: { id: string; viewBox?: string }) {
  const uid = `s${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const room = ROOMS[id];
  return (
    <svg className="scene" viewBox={viewBox} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image href={art(room.photo)} width="1200" height="800" preserveAspectRatio="xMidYMid slice" />
      {room.wash && <rect width="1200" height="800" fill={room.wash} opacity=".22" />}
      {room.front?.(uid)}
    </svg>
  );
}
