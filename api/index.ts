/** Vercel runs this file as the API. vercel.json sends every /api/… request here. */
export { app as default } from "../server/app.ts";
