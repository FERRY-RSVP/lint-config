// "react/jsx-runtime" is bundler-injected and legal: it is a "react/*" key in
// the manifest, not an "@esm.sh/*" one, so it must NOT be banned. Guards
// against the ban over-reaching to every "react" subpath.
import { jsx } from "react/jsx-runtime";

export const value = jsx;
