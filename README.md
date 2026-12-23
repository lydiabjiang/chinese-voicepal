# VoicePal 语伴

Practise Mandarin by stepping into a room and talking to the person inside it. Teacher Lin sits beside you and helps when you want her to.

## Run it

Needs Node 24.

```bash
npm install
npm run dev
```

Open http://localhost:5173. Use Chrome or Safari for voice input.

## Connect Gemini

Without a connection, each room plays a short written scene ("Scripted practice"). With one, the characters and Teacher Lin respond freely.

1. Create a key in [Google AI Studio](https://aistudio.google.com/api-keys) and turn on billing for its project. Speech and pictures need billing.
2. Copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`.
3. Restart `npm run dev`.

The same key writes the replies, speaks them and creates the portraits. Replies use `gemini-3.8-flash`. Set `GEMINI_CHAT_MODEL` or `GEMINI_TEACHER_MODEL` to change the model for the characters or for Teacher Lin.

## Voices

The voices are Gemini's. Every line known in advance is already recorded in `public/voices`, so scripted practice needs no key. Anything new, such as a live reply or a learner's own sentence, is spoken by the server, which needs the key. Without it, those lines use the device's own Mandarin voice.

Each character's voice and style are in `shared/scenarios.ts`, and Teacher Lin's are in `shared/voices.ts`. After changing a voice or any scripted line, run `npm run voices` to record what is missing. Gemini sometimes adds or swaps a small word, so listen to new recordings. `npm run voices -- <file name without extension>` records one again.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Web app on 5173, API on 8787 |
| `npm test` | Checks pinyin, the scripted scenes, reply parsing and the usage limits |
| `npm run voices` | Records scripted lines that have no audio yet |
| `npm run build && npm start` | Builds, then serves everything on http://localhost:8787 |

## Putting it online

The app is a Vercel project of its own, at voicepal.lydiajiang.dev. The portfolio (the portfolio-26 repo) is a separate project at lydiajiang.dev and only links here.

- Add `GEMINI_API_KEY` under Settings > Environment Variables in Vercel. Never commit it.
- Set a monthly spend cap for the key's project at https://aistudio.google.com/spend. It is the only firm limit on the bill, and can lag by about ten minutes.
- `server/limits.ts` limits each browser, each address and everyone together. Counts are in memory, so they slow people down but can reset. `.env.example` lists the settings.
- `vercel.json` sends every `/api/…` request to `api/index.ts`.

## Where things are

- `shared/scenarios.ts`: every room's character, goals, vocabulary and script. A character's `story` lists facts about their life that live replies stay true to. `others` adds more people, for a group conversation, and `menu` adds a menu to order from. Add a scenario here, then its picture in `src/components/Scene.tsx`, the character's portrait in `public/people` and `src/components/Bubble.tsx`, and its place on the wall in `src/components/Wall.tsx`.
- `shared/menus.ts`: the Sichuan and McDonald's menus. Prices are typical ones, not live.
- `server/prompts.ts`: how the characters and the teacher behave.
- `server/app.ts`: the API. The key stays here and never reaches the browser. `server/index.ts` runs it on this computer and `api/index.ts` runs it on Vercel.
- `server/limits.ts`: usage limits on everything that costs money.
- `server/gemini.ts`: every call to Gemini, and the choice of models.
- `server/speech.ts`: live speech from Gemini.
- `src/lib/speech.ts`: plays the voices, and listens to the learner.
- `src/components/Room.tsx`: the conversation.
- `src/lib/pinyin.ts`: corrections for neutral tones and characters with several readings.

## Good to know

- Conversations are sent to Google, which writes the replies and speaks them. The microphone uses the browser's own speech recognition, and some browsers, including Chrome, send microphone audio to their own speech service.
- There is no login. Online, anyone can start a conversation, and each one uses your Gemini credit up to the limits above.
- Settings and goals are saved in the browser. Conversations are not saved.

## Pictures

The photographs, prints and textiles in `public/art` come from Wikimedia Commons, the Cleveland Museum of Art, the WordPress Photo Directory and rawpixel. `src/lib/credits.ts` lists each one with its source and licence, and the app shows that list under **Picture credits**.

The people are AI-generated and don't exist. `npm run portraits` creates any that are missing, and `npm run portraits -- cafe` replaces one. It needs `GEMINI_API_KEY` in `.env` with billing turned on, and each image is charged to that key. The app only needs the finished pictures. Full-size originals are in `portraits/`.

The painted cut-outs on the wall (tangerines, birdcage, goldfish and so on) are AI-generated too, in the manner of old export watercolours. `src/components/Wall.tsx` sets where each one hangs, how far it drifts and whether it moves. The office, plane, teahouse and checkout scenes are AI-generated as well, and so are the eight rooms from the gym to the big trip.

Of the photographs and historical artworks, eleven are public domain or CC0. The market, café, taxi and hutong gate photographs are CC BY-SA: keep their credits visible, and share edited versions under the same licence.
