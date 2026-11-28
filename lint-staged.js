// Shared lint-staged config for FERRY-RSVP repositories.
//
// On commit, staged files are auto-fixed and formatted so every commit lands
// clean (fixes applied before the MR is opened). ESLint runs on code files;
// Prettier formats those plus JSON/CSS/Markdown.
export default {
  "*.{ts,tsx,js,jsx}": ["eslint --fix"],
  "*.{ts,tsx,js,jsx,json,css,md}": ["prettier --write"],
};
