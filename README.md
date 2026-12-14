# Dutch exercises

Practice for learning Dutch, made from the words I have already seen in my
Anki decks. Anki gives the base; the app puts those words in many contexts, to
read, hear, choose and write, until they are really mine. An agent writes the
exercise sets as JSON; the app shows them, picks a short daily mix and records
the results. The A2 exam (January 2027) is one milestone, not the frame.

https://alexeytsvetkov.github.io/dutch-exercises/

## Development

```sh
pnpm install
pnpm dev          # local server
pnpm test         # unit tests (Vitest)
pnpm e2e          # browser tests (Playwright)
pnpm shots        # screenshots for PR descriptions, in shots/
pnpm check-sets   # checks the sets, their words and their audio
pnpm audio        # makes the clips for listening exercises (needs the dotfiles)
pnpm report <export.json>   # the statistics of exported results, as text
```

`AGENTS.md` explains how to write sets, the exercise types and the design rules.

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
- **Words have levels**: seen (in Anki), recognized (right in 3 different
  exercises), used (written right in 2). This is the measure of progress,
  not points; the results page shows how the levels grow.
- **A daily mix, not a fixed plan.** The start page builds about 10 minutes
  from all sets: weak words, words that are due again in a new context, and
  the skill practised least. The page starts with the streak and the
  activity graph, then the mix as one line and a start button (the rows
  open on request), then the skills (least practised first), each a link
  to its exercises. A streak allows two rest days in a row.
- **Free writing is read by the teacher**, not scored by the app. It goes
  out with the export, so the app needs no AI, server or API key.
- **Audio is made locally and committed.** The clips come from the same
  checked Voxtral pipeline as the Anki audio; CI cannot run the models, so
  `check-sets` only checks that each clip is there and current.
- **Design with a reason** for each choice (see `AGENTS.md`): Dutch in a
  serif made for reading, the interface in a font made for legibility,
  lists instead of cards, one accent colour.
