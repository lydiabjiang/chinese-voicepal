import { useCallback, useEffect, useRef, useState } from "react";
import { lineId, voiceOf } from "../../shared/voices.ts";
import { post } from "./api.ts";
import recordings from "./recordings.json";

/* ---------- speaking ---------- */

/** Lines recorded in advance, by id. Everything else is spoken live by the server. */
const RECORDED = new Map((recordings as string[]).map((f) => [f.replace(/\.\w+$/, ""), `/voices/${f}`]));
const RATE = 24_000;
const KEEP = 40;

let audio: { ctx: AudioContext; meter: AnalyserNode; samples: Float32Array<ArrayBuffer> } | null = null;
function output() {
  if (!audio) {
    const ctx = new AudioContext();
    const meter = ctx.createAnalyser();
    meter.fftSize = 1024;
    meter.connect(ctx.destination);
    audio = { ctx, meter, samples: new Float32Array(meter.fftSize) };
  }
  return audio;
}

/** Lines already spoken in this visit, so hearing one again is instant and isn't billed twice. */
const heard = new Map<string, AudioBuffer[]>();
function remember(id: string, buffers: AudioBuffer[]) {
  heard.set(id, buffers);
  if (heard.size > KEEP) heard.delete(heard.keys().next().value!);
}

/** The line's audio, in pieces as they arrive. */
async function* load(ctx: AudioContext, who: string, text: string, slow: boolean, signal: AbortSignal): AsyncGenerator<AudioBuffer> {
  const id = lineId({ who, text, slow });
  const known = heard.get(id);
  if (known) return yield* known;
  const buffers: AudioBuffer[] = [];
  const file = RECORDED.get(id);
  const recorded = file ? await fetch(file, { signal }) : null;
  if (recorded?.ok) {
    const buffer = await ctx.decodeAudioData(await recorded.arrayBuffer());
    buffers.push(buffer);
    yield buffer;
  } else {
    const res = await post("/api/speech", { who, text, slow }, signal);
    if (!res.ok || !res.body) throw new Error("No speech");
    const reader = res.body.getReader();
    let rest = new Uint8Array(0);
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const bytes = new Uint8Array(rest.length + value.length);
      bytes.set(rest);
      bytes.set(value, rest.length);
      // A network chunk can end halfway through a sample.
      const count = bytes.length >> 1;
      rest = bytes.slice(count * 2);
      if (!count) continue;
      const view = new DataView(bytes.buffer);
      const buffer = ctx.createBuffer(1, count, RATE);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < count; i++) channel[i] = view.getInt16(i * 2, true) / 32768;
      buffers.push(buffer);
      yield buffer;
    }
  }
  remember(id, buffers);
}

const FEMALE = /ting-?ting|xiaoxiao|xiaoyi|yaoyao|huihui|flo|sandy|shelley|grandma|yue|lili|female|google/i;
const MALE = /yunxi|yunyang|yunjian|kangkang|eddy|reed|rocko|grandpa|li-?mu|male/i;

function deviceVoice(gender: "f" | "m") {
  const zh = speechSynthesis.getVoices().filter((v) => /^(zh[-_]CN|cmn)/i.test(v.lang));
  const isFemale = (v: SpeechSynthesisVoice) => FEMALE.test(v.name);
  const isMale = (v: SpeechSynthesisVoice) => !isFemale(v) && MALE.test(v.name);
  const natural = (v: SpeechSynthesisVoice) => (/natural|premium|enhanced|google|ting-?ting|li-?mu/i.test(v.name) ? 1 : 0);
  const pool = zh.filter(gender === "f" ? isFemale : isMale);
  return (pool.length ? pool : zh).sort((a, b) => natural(b) - natural(a))[0];
}

export function useSpeaker() {
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const job = useRef<AbortController | null>(null);
  /** Set while the device's own voice is talking. It doesn't share its audio, so the waves are estimated. */
  const device = useRef(false);

  const stop = useCallback(() => {
    job.current?.abort();
    job.current = null;
    device.current = false;
    window.speechSynthesis?.cancel();
    setSpeaking(null);
  }, []);

  useEffect(() => {
    // Some browsers only load their voices once asked.
    window.speechSynthesis?.getVoices();
    return stop;
  }, [stop]);

  const useDevice = useCallback((key: string, text: string, gender: "f" | "m", slow: boolean, mine: AbortController) => new Promise<boolean>((done) => {
    const voice = window.speechSynthesis && deviceVoice(gender);
    if (!voice) {
      setSpeaking(null);
      setProblem("Gemini's voice isn't available, and this device has no Mandarin voice.");
      return done(false);
    }
    setProblem("Gemini's voice isn't available right now, so you're hearing this device's voice.");
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = "zh-CN";
    u.rate = slow ? 0.6 : 0.9;
    u.onstart = () => {
      if (job.current !== mine) return;
      device.current = true;
      setSpeaking(key);
    };
    mine.signal.addEventListener("abort", () => done(false), { once: true });
    u.onend = u.onerror = () => {
      done(!mine.signal.aborted);
      if (job.current === mine) stop();
    };
    speechSynthesis.speak(u);
  }), [stop]);

  /**
   * `key` identifies what is being said, so the UI can animate the right thing. `who` is a speaker id or "teacher".
   * Resolves when the line is over: true if it ran its course, false if it was interrupted or couldn't play.
   */
  const speak = useCallback(
    async (key: string, text: string, who: string, slow: boolean): Promise<boolean> => {
      const voice = voiceOf(who);
      if (!text || !voice) return false;
      stop();
      const mine = new AbortController();
      job.current = mine;
      const { signal } = mine;
      let started = false;
      try {
        const { ctx, meter } = output();
        // Until the first click or key press on the page, browsers hold audio back.
        // Waiting would make the line play at some odd later moment, so skip it.
        const running = () => ctx.state === "running";
        if (!running()) {
          await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
          if (signal.aborted) return false;
          if (!running()) {
            stop();
            return false;
          }
        }
        let at = 0;
        let last: AudioBufferSourceNode | null = null;
        for await (const buffer of load(ctx, who, text, slow, signal)) {
          if (signal.aborted) return false;
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(meter);
          at = Math.max(at, ctx.currentTime + (started ? 0.02 : 0.08));
          source.start(at);
          at += buffer.duration;
          signal.addEventListener("abort", () => source.stop(), { once: true });
          last = source;
          if (!started) {
            started = true;
            setProblem("");
            setSpeaking(key);
          }
        }
        if (signal.aborted) return false;
        if (!last) throw new Error("No speech");
        // The final piece may already have finished if the stream closed late.
        await new Promise<void>((r) => {
          setTimeout(r, Math.max(0, at - ctx.currentTime) * 1000 + 60);
          signal.addEventListener("abort", () => r(), { once: true });
        });
        if (signal.aborted) return false;
        stop();
        return true;
      } catch {
        if (signal.aborted || job.current !== mine) return false;
        // If the line broke off partway, let the learner replay it. Don't start again in another voice.
        if (!started) return useDevice(key, text, voice.gender, slow, mine);
        stop();
        return true;
      }
    },
    [stop, useDevice],
  );

  /** Loudness right now, from 0 to 1. */
  const loudness = useCallback(() => {
    if (device.current) {
      const t = performance.now() / 1000;
      return 0.3 + 0.4 * Math.abs(Math.sin(t * 6.3) * Math.sin(t * 2.3 + 1));
    }
    if (!audio) return 0;
    audio.meter.getFloatTimeDomainData(audio.samples);
    let sum = 0;
    for (const s of audio.samples) sum += s * s;
    // Curved, so loud voices still have room to move and quiet ones still show.
    return 1 - Math.exp(-6 * Math.sqrt(sum / audio.samples.length));
  }, []);

  return { speak, stop, speaking, loudness, problem };
}

/* ---------- listening ---------- */

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionWindow = {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const PROBLEMS: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser's site settings, or type instead.",
  "service-not-allowed": "Microphone access is blocked. Allow it in your browser's site settings, or type instead.",
  "no-speech": "I didn't hear anything. Tap the microphone and try again.",
  "audio-capture": "No microphone was found. You can type instead.",
  network: "This browser can't reach its speech service. Try Chrome or Safari, or type instead.",
  "language-not-supported": "This browser can't recognise Mandarin. Try Chrome or Safari, or type instead.",
};

export function useListener(onText: (text: string, final: boolean) => void) {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState("");
  const rec = useRef<Recognition | null>(null);
  const handler = useRef(onText);
  handler.current = onText;
  const w = window as unknown as RecognitionWindow;
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;

  useEffect(
    () => () => {
      const r = rec.current;
      rec.current = null;
      r?.abort();
    },
    [],
  );

  const start = useCallback(() => {
    if (rec.current) return;
    if (!Ctor) {
      setProblem("This browser has no speech recognition. Try Chrome or Safari, or type instead.");
      return;
    }
    setProblem("");
    const r = new Ctor();
    r.lang = "zh-CN";
    r.interimResults = true;
    r.continuous = false;
    let text = "";
    r.onresult = (e) => {
      text = Array.from(e.results, (alt) => alt[0].transcript).join("");
      if (rec.current === r) handler.current(text, false);
    };
    r.onerror = (e) => {
      if (rec.current === r && e.error !== "aborted") {
        setProblem(PROBLEMS[e.error] ?? "Speech recognition stopped. Try again, or type instead.");
      }
    };
    r.onend = () => {
      if (rec.current !== r) return;
      rec.current = null;
      setListening(false);
      if (text) handler.current(text, true);
    };
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      rec.current = null;
      setProblem("The microphone couldn't start. Try again, or type instead.");
    }
  }, [Ctor]);

  /** Finish speaking and use what was heard. */
  const finish = useCallback(() => rec.current?.stop(), []);
  /** Throw away what was heard. */
  const cancel = useCallback(() => {
    const r = rec.current;
    rec.current = null;
    r?.abort();
    setListening(false);
  }, []);

  return { listening, problem, clearProblem: () => setProblem(""), start, finish, cancel };
}
