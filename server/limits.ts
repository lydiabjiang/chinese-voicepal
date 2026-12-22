import type { NextFunction, Request, Response } from "express";

/**
 * Limits on the routes that spend Gemini credit. One exchange uses about four requests:
 * the reply, its voice, Teacher Lin's check, and sometimes a hint.
 *
 * Counts are kept in memory, so each copy of the server that Vercel runs has its own, and a
 * restart clears them. They slow people down. The spend cap in Google AI Studio is what
 * guarantees the bill, so set that too.
 */
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const number = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return n > 0 ? n : fallback;
};

type Count = { n: number; until: number };

export class Limiter {
  private counts = new Map<string, Count>();
  private rules: { name: string; max: number; ms: number }[];
  constructor(rules: { name: string; max: number; ms: number }[]) {
    this.rules = rules;
  }

  private current(id: string, now: number) {
    const c = this.counts.get(id);
    return c && c.until > now ? c : undefined;
  }

  /** Counts one request against every rule it has a key for. Returns the rule that is used up, if any. */
  take(keys: Record<string, string | undefined>, now = Date.now()): { rule: string; seconds: number } | null {
    if (this.counts.size > 5000) for (const [id, c] of this.counts) if (c.until <= now) this.counts.delete(id);
    const used = this.rules.filter((r) => keys[r.name] !== undefined).map((r) => ({ ...r, id: `${r.name}:${keys[r.name]}` }));
    for (const r of used) {
      const c = this.current(r.id, now);
      if (c && c.n >= r.max) return { rule: r.name, seconds: Math.ceil((c.until - now) / 1000) };
    }
    for (const r of used) {
      const c = this.current(r.id, now);
      if (c) c.n++;
      else this.counts.set(r.id, { n: 1, until: now + r.ms });
    }
    return null;
  }

  full(name: string, key: string, now = Date.now()) {
    const rule = this.rules.find((r) => r.name === name);
    return Boolean(rule && (this.current(`${name}:${key}`, now)?.n ?? 0) >= rule.max);
  }
}

let limiter: Limiter | null = null;
/** Made when first used, because .env is loaded after this file. */
const limits = () =>
  (limiter ??= new Limiter([
    { name: "everyone", max: number("LIMIT_EVERYONE_DAY", 1500), ms: DAY },
    // Higher than the per-browser limit, because a household or a classroom shares an address.
    { name: "address", max: number("LIMIT_ADDRESS_10_MIN", 300), ms: 10 * MINUTE },
    { name: "browser", max: number("LIMIT_BROWSER_10_MIN", 100), ms: 10 * MINUTE },
    { name: "browserDay", max: number("LIMIT_BROWSER_DAY", 400), ms: DAY },
  ]));

/** True once today's shared allowance is gone. New visitors then get scripted practice, which is free. */
export const spent = () => limits().full("everyone", "all");

export function limited(req: Request, res: Response, next: NextFunction) {
  // Vercel sets x-real-ip itself. Anywhere else it could be made up, so use the connection.
  const address = (process.env.VERCEL && req.get("x-real-ip")) || req.socket.remoteAddress || "unknown";
  const visitor = req.get("x-visitor");
  const browser = visitor && /^[\w-]{8,64}$/.test(visitor) ? visitor : undefined;
  const over = limits().take({ everyone: "all", address, browser, browserDay: browser });
  if (!over) return next();
  res.setHeader("Retry-After", over.seconds);
  res.status(429).json({
    error:
      over.rule === "everyone"
        ? "VoicePal has reached its limit for today. Come back tomorrow, or reload for scripted practice."
        : over.rule === "browserDay"
          ? "You've reached today's limit for conversations. Come back tomorrow!"
          : `You've been talking a lot! Take a break and try again in ${Math.max(1, Math.ceil(over.seconds / 60))} min.`,
  });
}
