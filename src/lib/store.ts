import { useCallback, useEffect, useState } from "react";
import type { Level } from "../../shared/scenarios.ts";

export type Settings = {
  level: Level;
  pinyin: boolean;
  english: boolean;
  voice: boolean;
  slow: boolean;
  autoSend: boolean;
};

const DEFAULTS: Settings = { level: "beginner", pinyin: true, english: true, voice: true, slow: false, autoSend: true };

function load<T extends object>(key: string, fallback: T): T {
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(key) ?? "{}") };
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private browsing: settings just won't persist */
  }
}

export function useSettings() {
  const [settings, set] = useState(() => load("voicepal.settings", DEFAULTS));
  useEffect(() => save("voicepal.settings", settings), [settings]);
  const update = useCallback((patch: Partial<Settings>) => set((s) => ({ ...s, ...patch })), []);
  return [settings, update] as const;
}

export type Progress = Record<string, number[]>;

export function useProgress() {
  const [progress, set] = useState<Progress>(() => load("voicepal.progress", {}));
  useEffect(() => save("voicepal.progress", progress), [progress]);
  const record = useCallback(
    (id: string, goals: number[]) => set((p) => ({ ...p, [id]: [...new Set([...(p[id] ?? []), ...goals])] })),
    [],
  );
  return [progress, record] as const;
}

/** #/room/<id> → id, anything else → null */
export function useRoom() {
  const read = () => location.hash.match(/^#\/room\/([\w-]+)$/)?.[1] ?? null;
  const [room, setRoom] = useState(read);
  useEffect(() => {
    const on = () => setRoom(read());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return room;
}
