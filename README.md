# Dutch exercises

Practice exercises for learning Dutch (A2), made from the words I have already
seen in my Anki decks. An agent writes the exercise sets as JSON; the app shows
them and records the results.

## Development

```sh
pnpm install
pnpm dev          # local server
pnpm test         # unit tests (Vitest)
pnpm e2e          # browser tests (Playwright)
pnpm shots        # screenshots for PR descriptions, in shots/
```

`pnpm check-sets` checks the sets and lists the Dutch words that are not in
`vocab/` (the words seen in Anki). `AGENTS.md` explains how to write sets.

`scripts/publish-shots pr-<n>` uploads the screenshots to the `pr-assets`
branch and prints the Markdown links.

## Decisions

- **Static site on GitHub Pages.** No server to run or pay for, and it works
  on the phone. Routes use the URL hash, so Pages needs no rewrites.
- **React + Vite + TypeScript**, plain CSS with colour tokens (light and dark).
  Few dependencies, so the app stays easy to change for an agent.
- **Exercise sets are JSON files in `sets/`.** They are bundled at build
  time and checked by a unit test, so a bad set fails CI, not the page.
- **Exercise types are plugins** (`src/exercises/`). A type is a schema, a
  view and a list of its Dutch text. The views use shared components
  (`ChoiceList`, `TextAnswer`, `Feedback`), so every type looks and behaves
  the same. To add a type, write one file and list it in `registry.ts`.
- **Results stay in the browser** (localStorage), one record per finished
  set, with every answer, the tested words and the time. Export and import
  move them between the phone and the laptop, and to the teacher:
  `pnpm report <export.json>` prints the same statistics as text. No account
  and no backend; if syncing becomes a pain, the store is one small module
  (`src/data/store.ts`) to replace.
