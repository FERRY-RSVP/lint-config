// ESLint preset for FERRY-RSVP import-map libraries (data and UI).
//
// The Node/worker base plus the import-map boundary (`importMap: true`): an
// import-map-library is loaded on the page and externalises React and the
// other shared deps exactly like a slice, so its source must use the bare
// "@esm.sh/<name>" specifiers, not node_modules copies. (React UI libraries
// such as web-ux use the `slice` preset for JSX + hooks rules; this preset
// serves the data and non-JSX import-map-libraries on `ferry.library`.)
// UI-library (Storybook) nuances are still deferred to the rollout that first
// adopts them; this stays a distinct array so a later refinement can append
// without touching the worker preset.
import { makeNodePreset } from "./core.js";

export const library = makeNodePreset({ importMap: true });
