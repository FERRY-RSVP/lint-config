// ESLint preset for FERRY-RSVP import-map libraries (data and UI).
//
// Currently identical to the Node/worker preset. UI-library (Storybook) and
// data-library nuances are deferred to the rollout that first adopts them, per
// the spec; this is a distinct array so a repo (or a later refinement) can
// append without touching the worker preset.
import { makeNodePreset } from "./core.js";

export const library = makeNodePreset();
