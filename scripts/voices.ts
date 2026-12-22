/**
 * Records every line that is known in advance with Gemini, so the app can play them
 * instantly, for free, and without a key.
 *
 *   npm run voices                     any that are missing, and removes unused ones
 *   npm run voices -- market-1a2b...   these again, by file name without the extension
 *
 * Each recording is billed to GEMINI_API_KEY (.env).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { knownLines, lineId, voiceOf, type Line } from "../shared/voices.ts";

if (existsSync(".env")) process.loadEnvFile(".env");
const { SAMPLE_RATE, speech } = await import("../server/speech.ts");
const { GeminiError } = await import("../server/gemini.ts");

const OUT = "public/voices";
const INDEX = "src/lib/recordings.json";
const AT_ONCE = 6;

function wav(pcm: Buffer) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SAMPLE_RATE, 24); h.writeUInt32LE(SAMPLE_RATE * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

async function record(line: Line) {
  const chunks: Buffer[] = [];
  for await (const c of speech(line.text, voiceOf(line.who)!, line.slow, AbortSignal.timeout(60_000))) chunks.push(c);
  const base = path.join(OUT, lineId(line));
  writeFileSync(`${base}.wav`, wav(Buffer.concat(chunks)));
  // afconvert comes with macOS and makes files about a tenth of the size.
  if (process.platform === "darwin") {
    execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "48000", `${base}.wav`, `${base}.m4a`]);
    rmSync(`${base}.wav`);
  }
}

if (!process.env.GEMINI_API_KEY) {
  console.error("Add GEMINI_API_KEY to .env first.");
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });
const lines = new Map(knownLines().map((l) => [lineId(l), l]));
const stem = (f: string) => f.replace(/\.\w+$/, "");
const recorded = () => readdirSync(OUT).filter((f) => /\.(m4a|wav)$/.test(f));

const asked = process.argv.slice(2);
const unknown = asked.filter((id) => !lines.has(id));
if (unknown.length) {
  console.error(`Not a known line: ${unknown.join(", ")}`);
  process.exit(1);
}
for (const f of recorded()) if (!lines.has(stem(f))) rmSync(path.join(OUT, f));
const have = new Set(recorded().map(stem));
const todo = asked.length ? asked : [...lines.keys()].filter((id) => !have.has(id));
console.log(`${todo.length} to record.`);

let done = 0;
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let id = todo.shift(); id; id = todo.shift()) {
    for (let attempt = 1; ; attempt++) {
      try {
        await record(lines.get(id)!);
        if (++done % 25 === 0) console.log(`${done} done`);
        break;
      } catch (e) {
        const status = e instanceof GeminiError ? e.status : 0;
        if (attempt >= 4 || [400, 401, 403, 404].includes(status)) {
          console.error(`${id} (${lines.get(id)!.text}): ${status} ${(e as Error).message}`);
          process.exitCode = 1;
          break;
        }
        await new Promise((r) => setTimeout(r, 3000 * attempt));
      }
    }
  }
}));
writeFileSync(INDEX, `${JSON.stringify(recorded().sort(), null, 0).replaceAll(",", ",\n")}\n`);
console.log(`${done} recorded. ${recorded().length} of ${lines.size} lines ready.`);
