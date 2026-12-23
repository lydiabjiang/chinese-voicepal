/**
 * Creates the characters' portraits with Gemini. Originals go in portraits/, and the
 * smaller copies the app shows go in public/people.
 *
 *   npm run portraits                  any that are missing
 *   npm run portraits -- cafe taxi     these again, replacing what is there
 *
 * Each image is billed to GEMINI_API_KEY (.env). The app itself never calls Gemini.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");
const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_IMAGE_MODEL ?? "gemini-nano-banana-3";
const ORIGINALS = "portraits";
const OUT = "public/people";

const PEOPLE: Record<string, string> = {
  market: "a Chinese woman of about 58 who has run a vegetable stall for twenty years. Short permed black hair with a little grey, sun-touched cheeks, lively eyes, a warm open smile. Burgundy cotton blouse under a dark green canvas apron",
  cafe: "a Chinese woman of about 25, a barista. Black hair in a loose low ponytail with a few stray strands, friendly bright smile. Cream linen shirt under a sage green apron",
  relatives: "a Chinese woman of about 70, an affectionate, slightly nosy aunt at New Year. Silver hair in a neat low bun, fine gold-rimmed glasses, small jade earrings, a delighted, crinkle-eyed smile. Deep red knitted cardigan with a small pearl necklace",
  party: "a Chinese man of about 28, an easygoing illustrator. Slightly shaggy black hair, relaxed half smile. Mustard roll-neck jumper under a brown corduroy jacket",
  street: "a Chinese man of about 76, a retired teacher who lives in an old Beijing lane. White hair under a grey flat cap, round wire glasses, deep smile lines, a kind, unhurried expression. Navy cotton jacket with traditional knotted buttons",
  hotpot: "a Chinese man of about 23, an energetic waiter. Neat short black hair, a quick, cheeky grin. Black mandarin-collar uniform shirt with dark red piping",
  taxi: "a Chinese man of about 52, a dry-humoured taxi driver. Short greying hair, light stubble, weathered face, one eyebrow slightly raised with an amused half smile. Slate blue work jacket over a pale grey shirt",
  pharmacy: "a Chinese woman of about 45, a calm, precise doctor of traditional medicine. Black hair pinned up, slim tortoiseshell glasses, a small, dry, reassuring smile. White doctor's coat over a jade green blouse",
  office: "a Chinese man of about 31, a good-humoured product designer. Short, slightly tousled black hair, black-framed glasses, an amused, friendly smile. Olive green overshirt over a white T-shirt",
  plane: "a Chinese woman of about 36 who runs a small guesthouse. Shoulder-length wavy dark brown hair, light freckles and a faint tan, an open, curious smile. Rust-coloured linen shirt with a small silver pendant",
  friend: "a Chinese man of about 33, a museum curator who cycles. Neatly parted black hair, short beard stubble, slightly sunburnt nose and cheeks, a wide, delighted smile. Soft navy blue crew-neck jumper",
  checkout: "a Chinese woman of about 44, a brisk, friendly supermarket cashier. Black hair clipped back, a round face, a quick, helpful smile. Plain red work waistcoat over a pale blue shirt",
  gym: "a Chinese woman of about 30, a friendly regular at a gym. Black hair in a high ponytail with a few loose strands, a light healthy flush, a relaxed, open grin. Plain charcoal sports T-shirt with a small towel round her neck",
  dogs: "a Chinese man of about 23, a veterinary student who walks dogs. Fluffy black hair, a gentle, slightly shy smile. Forest green fleece jacket over a white T-shirt, with a plain dog lead slung across his chest",
  dinner: "a Chinese woman of about 29, a lively nurse who loves food. Shoulder-length black hair with a side parting, dimples, a mischievous, enthusiastic smile. Bright tomato-red knitted jumper",
  ajie: "a Chinese man of about 30, a sensible, dry-humoured accountant. Short tidy black hair, rectangular metal glasses, one corner of his mouth raised in a wry smile. Soft grey-blue buttoned shirt with the sleeves rolled up",
  restaurant: "a Chinese woman of about 48, a warm, quick waitress in a home-style Sichuan restaurant. Black hair in a neat bun, rosy cheeks, a hearty smile. Dark indigo cotton jacket uniform with cloth knot buttons",
  fastfood: "a Chinese man of about 20, a cheerful student working at a fast-food counter. Short black hair under a plain dark cap, a fresh, eager smile. Plain dark grey polo uniform with a thin mustard yellow collar, no logo",
  american: "a Chinese man of about 62, a retired tram mechanic with endless curiosity. Thick salt-and-pepper hair, friendly creases round bright eyes, a wide, interested smile. Beige zip-up jacket over a checked shirt",
  bump: "a Chinese woman of about 41, an architect on her way to a meeting. Chin-length black hair, slightly windswept, a composed face with a forgiving half smile. Camel wool coat over a black roll-neck",
  trip: "a Chinese woman of about 32, a primary school music teacher who loves planning trips. Long black hair in a loose plait over one shoulder, an excited, bright-eyed smile. Teal linen shirt with a thin striped scarf",
  teacher: "a Chinese woman of about 36, a patient, witty language teacher. Sleek black bob with a soft fringe, thin round glasses, an encouraging smile. Ivory silk blouse with a red neck scarf",
};

const prompt = (who: string) =>
  `Editorial portrait photograph of ${who}.
A believable, ordinary person, not a model and not resembling any celebrity: natural skin texture with pores and small asymmetries, no beauty retouching.
Head and shoulders, face centred and turned slightly, looking into the camera, with clear space above the head. The face fills about 45% of the frame height, so it can be cropped to a circle.
Soft window light from the left, gentle shadow on the right. Plain, softly blurred warm grey-brown plaster wall behind.
85mm lens at f/2.8, rich but muted film colour, fine grain. No text, no logo, no border.`;

/** sips comes with macOS. Elsewhere the app uses the original as it is. */
function shrink(from: string, to: string) {
  if (process.platform !== "darwin") return copyFileSync(from, to);
  execFileSync("sips", ["-Z", "800", "-s", "format", "jpeg", "-s", "formatOptions", "80", from, "--out", to], { stdio: "ignore" });
}

async function create(id: string) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": KEY! },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt(PEOPLE[id]) }] }],
      generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "1:1" } },
    }),
    signal: AbortSignal.timeout(120_000),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${body.error?.message ?? ""}`);
  const parts: { thought?: boolean; inlineData?: { mimeType: string; data: string } }[] = body.candidates?.[0]?.content?.parts ?? [];
  const image = parts.filter((p) => p.inlineData && !p.thought).at(-1)?.inlineData;
  if (!image) throw new Error(`No image came back (${body.candidates?.[0]?.finishReason ?? body.promptFeedback?.blockReason ?? "unknown reason"}).`);
  const file = `${ORIGINALS}/${id}.${image.mimeType.includes("png") ? "png" : "jpg"}`;
  writeFileSync(file, Buffer.from(image.data, "base64"));
  shrink(file, `${OUT}/${id}.jpg`);
  console.log(`${file} (${Math.round(image.data.length * 0.00075)} KB)`);
}

if (!KEY) {
  console.error("Add GEMINI_API_KEY to .env first.");
  process.exit(1);
}
for (const dir of [ORIGINALS, OUT]) mkdirSync(dir, { recursive: true });
const asked = process.argv.slice(2);
const unknown = asked.filter((id) => !PEOPLE[id]);
if (unknown.length) {
  console.error(`Unknown: ${unknown.join(", ")}. Choose from ${Object.keys(PEOPLE).join(", ")}.`);
  process.exit(1);
}
const todo = asked.length ? asked : Object.keys(PEOPLE).filter((id) => !existsSync(`${OUT}/${id}.jpg`));
// Three at a time keeps clear of rate limits. A failure doesn't stop the others.
while (todo.length) {
  await Promise.all(todo.splice(0, 3).map((id) => create(id).catch((e: Error) => {
    console.error(`${id}: ${e.message}`);
    process.exitCode = 1;
  })));
}
