// ESLint preset for FERRY-RSVP Cloudflare Workers and other Node code.
// The shared non-React quality preset; no React plugins or browser globals.
import { makeNodePreset } from "./core.js";

export const worker = makeNodePreset();
