/** Runs the API, and the built app if there is one, on this computer. On Vercel, api/index.ts is used instead. */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { app } from "./app.ts";
import { chatModel, connected, teacherModel } from "./gemini.ts";

// .env is optional: without a key the app runs in scripted practice.
if (existsSync(".env")) process.loadEnvFile(".env");

const PORT = Number(process.env.PORT ?? 8787);

app.use(express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist")));

app.listen(PORT, "127.0.0.1", async () => {
  console.log(`VoicePal API on http://127.0.0.1:${PORT}`);
  console.log((await connected()) ? `Connected to Gemini (${[...new Set([chatModel(), teacherModel()])].join(", ")}).` : "Gemini isn't connected. Running in scripted practice mode.");
});
