# Agent notes

The app shows Dutch exercise sets to one learner. The goal is to learn
Dutch in general: words from Anki, used in many contexts, for reading,
listening, writing and speaking. The A2 Lezen exam (2027-01-25) is one
milestone, not the frame. Agents write the sets; the learner does them in the
browser (https://alexeytsvetkov.github.io/zendutch/) and exports the
results for the teacher.

## Commands

```sh
pnpm check-sets [id ...]   # format errors and missing audio (fail), unknown Dutch words (to judge)
pnpm audio                 # make the clips for listening exercises (needs the dotfiles)
pnpm test                  # unit tests, including "every set is valid"
pnpm e2e                   # browser tests; they play every set to the end
pnpm shots                 # screenshots for PRs, in shots/
pnpm report <file.json>    # the statistics of an exported results file, as text
```

## Workflow

All work — features, bug fixes, docs, and new exercise sets — must follow the
GitHub issue and PR workflow (never commit directly to `main`):

1. **Issue first.** Every PR must correspond to a GitHub issue. If one does not
   exist yet, create it (`gh issue create`) before starting work.
2. **Branch & PR.** Create a branch off up-to-date `main`, make focused changes,
   and open a PR referencing the issue (`Closes #<n>`). One PR per issue (or
   one PR per batch of sets).
3. **Checks & merge.** Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and
   `pnpm check-sets` locally, push, wait for CI to pass, and squash-merge
   (`gh pr merge --squash --delete-branch`). GitHub Pages deploys `main`.
4. **PR descriptions.** Summarize what changed and how it was tested. For a
   batch of sets, list the sets and what they practise; no screenshots unless
   the change introduces or modifies UI.

## Writing a set

A set is one file, `sets/<id>.json`; the id is the file name. Lowercase,
digits and dashes, numbered by topic: `reading-02`, `articles-03`.

```json
{
  "id": "reading-02",
  "title": "An e-mail from work",
  "description": "One sentence: what it practises.",
  "created": "2026-12-14",
  "skill": "reading",
  "tags": ["exam"],
  "newWords": [],
  "exercises": [ ... ]
}
```

The home page groups sets by **skill**: `reading`, `listening`,
`writing`, `grammar`, `vocabulary`. Each type has a default skill (in the
table); `skill` on the set sets it for all its exercises, and `skill` on an
exercise overrides both. The results count answers per skill, so pick the
skill the answer really trains: a de/het choice is `grammar`, not the
`vocabulary` default of `choice`. The title says what the set is about,
without the skill ("An e-mail from work", not "Reading: ..."). The tag
`exam` marks the A2 exam format; the list shows it as *A2 exam*.

Every exercise has an `id` (unique in the set) and a `type`, and may have
`words` (the tested words, written as in Anki: `het gebouw`) and an
`explanation` (shown after the answer; `**bold**` works). Always fill in
`words` (per question in a reading text): the word levels and the weak
words come from them. `pnpm check-sets` lists answers without words, and
words that are not written as in Anki.

### Word levels

The point of the app is to take words from Anki into many contexts. Each
word has a level:

| level | when |
|---|---|
| seen | it is in Anki |
| recognized | a correct answer that tests it in 3 different exercises |
| used | written correctly by the learner in 2 different exercises |

An exercise is one context, however often the learner repeats it. A type
says if its answers recognize or produce their words (`mode` in its
`ExerciseKind`; `typed` produces, the others recognize). `pnpm report`
lists the words that are almost recognized, the recognized words that are
not used yet, and the Anki words never tested. Build the next sets from
those lists: put an almost-recognized word in a new context, and ask the
learner to write a recognized one.

| type | skill | for | fields |
|---|---|---|---|
| `choice` | vocabulary | one question, 2–6 options | `prompt` (`___` is a gap), `options`, `answer`, `instruction`, `keepOrder` |
| `typed` | writing | translate, fill a gap | `prompt`, `promptLang` (`nl` default, `en` for English prompts), `answers` (all accepted; the first is shown), `instruction`, `hint` |
| `reading` | reading | a text with questions | `label` (`E-mail`, `Brief`, `Mededeling`, `Advertentie`), `title`, `text` (empty line = paragraph), `questions` [{`id`, `question`, `options` (3), `answer`, `explanation`, `words`}], `glossary` {word: meaning}, `timeLimitMinutes` |
| `order` | grammar | word order | `sentence`, `translation`, `alternatives` (other correct orders), `chunks` (multi-word tiles) |
| `cloze` | vocabulary | known words in a new short text | `text` with `{{huis}}` gaps (`{{huis\|woning}}` accepts both), `bank` (tiles to place: recognize; without it the learner types: produce), `distractors` (extra tiles), `hints` (one per gap, shown in the empty field), `words` (one per gap, in order), `title`, `instruction` |
| `match` | vocabulary | associations: opposites, verb + noun, de/het, categories | either `pairs` [{`left`, `right`, `words`}] (2–8; each right item fits only one left item) or `groups` [{`name`, `items`}] (2–4 groups; an item is a string, or {`text`, `word`} when the tested word differs: `{"text": "huis", "word": "het huis"}`), `instruction` |
| `dialogue` | writing | a conversation; the learner says some lines | `you` (the learner's speaker), `lines`: said lines {`speaker`, `text`} and turns {`speaker`, `options` + `answer` (choose: recognize) or `answers` + `hint` (type: produce), `explanation`, `words`}, `title`, `instruction`. Distractors must be wrong in the situation, not only in grammar. A dialogue with only choices trains `reading`: set `skill` |
| `listening` | listening | a clip to listen to | `text` (what the clip says; shown after the answer), `questions` (as in `reading`: recognize) or nothing for a dictation (type what you hear: produce, with `alternatives` and `words`), `instruction`. Needs its clip: see below |
| `writing` | writing | free writing, 3–5 sentences, read by the teacher | `prompt` (`promptLang`, default `en`), `use` (words to use, as in Anki; they are the exercise's words), `sentences`, `example` (shown after the learner hands the text in). No score and no word level: correct the texts from `pnpm report`, and make the next set from the mistakes |

For "which word does not fit", use `choice` with the words as options and
`keepOrder`. Examples of each type: the files in `sets/`.

### Content rules

- **Only words the learner has seen.** `vocab/seen.json` is the export from
  Anki, with the date of the first review and optional `form` / `meaning`
  fields (refresh it with `seen_words.py` from the dotfiles `dutch-anki` skill
  before you write, and commit it: the app shows the count); `vocab/core.json`
  has the words from the first lessons. Both are validated against Zod schemas.
  Run `pnpm check-sets <id>`: for each word it lists, use a known word, or
  keep it on purpose and put it in `newWords` or in the reading `glossary`.
  The check knows the common inflections only, so a listed form of a known
  word (an irregular past tense) is fine if the learner had it.
- **One correct answer.** For `typed`, list every correct variant in
  `answers`. Case, spaces and final punctuation are ignored; accents count.
- **Reading texts are real-life texts**: a letter, e-mail, notice, advert,
  website, chat message or a short story. Aim for ~92–96% known running words
  rather than twisting sentences into unnatural circumlocutions to stay at 100%;
  put useful new/domain words (including separable verbs like `uitnodigen`) in
  `glossary`. Glossed words are highlighted inline on hover/tap (with both
  halves of split separable verbs co-highlighted), and known words can be
  looked up by selecting them and clicking *Look up*. On `exam`-tagged sets,
  word hints start hidden behind a toggle until enabled or finished. Looked-up
  words are logged on the attempt (`lookups`) and reported by `pnpm report`.
  Questions in Dutch. For the `exam` tag, follow the exam: a practical text,
  three options, close distractors taken from the text.
- **Grammar only from the plan's current phase**, and no idioms where the
  English uses another verb.
- About 5–15 answers a set: one sitting of 5–10 minutes.
- **Stories** (`story-NN`, tag `story`, `label: "Verhaal"`): short episodes
  about Omar (new in town, works in an office) and his neighbour Sanne, in
  the present tense. Each episode reuses words from the earlier ones and
  adds a few; a cloze, a dialogue or a dictation after the text uses its
  words again. Keep the characters and facts consistent with the earlier
  episodes.
- **Each exercise stands alone.** The *Today* page mixes exercises from
  all sets (`src/data/today.ts`): words that are due again, weak words and
  the least practised skill, about 10 minutes. So an exercise must make
  sense without the exercises around it, and its `words` decide when it is
  picked.

### Audio

A `listening` exercise needs its clip in `audio/<set id>--<exercise id>.mp3`.
`pnpm audio` makes the missing ones and the ones whose text changed, and
deletes clips no exercise uses; `audio/manifest.json` records the text of
each clip. It runs `dutch-speak` from the dotfiles (Voxtral TTS, and Whisper
must hear the same text), so it works only on the teacher's Mac; commit the
clips. `pnpm check-sets` fails when a clip is missing or stale. Keep the
texts short (one to three sentences) and spell numbers and times the way
they are said (*half negen*), so that Whisper can check them.

## Reading the results

The learner exports `zendutch-results-<date>.json` from the Results page
(usually to `~/Downloads`). `pnpm report <file>` prints the trend, the
correct % per exercise type, the weak words and the recent mistakes. Use
it to choose the next sets.

## Adding an exercise type

A type is one file in `src/exercises/` that exports an `ExerciseKind`
(`types.ts`): a zod schema, a view and `dutchText`. List it in
`registry.ts`. Build the view from the shared components in
`src/components/` (`ChoiceList`, `TextAnswer`, `TileBank`, `Feedback`,
`Passage`), so it looks like the others, and call `onComplete` once with one
`ItemResult` per answer. If an exercise has more than one answer, add
`questionCount` and `answerWords`, so the list and `check-sets` count them. Add an example set, make sure the e2e helper in
`e2e/smoke.spec.ts` can answer it, add a screenshot to `e2e/shots.spec.ts`,
and show it in the PR (`scripts/publish-shots pr-<n>`).

Results are stored by `src/data/store.ts` (localStorage). The export
format is `ResultsExport` in `src/data/attempts.ts`; bump its `version` if
the shape changes.

## Design

Each choice has a reason; keep to these rules, so that the app does not
drift to the generic look of generated UIs.

- **Paper and ink.** A warm paper background, near-black text, one accent
  (orange) for focus, progress and the current item. Green and red mean
  only right and wrong. No gradients, no shadows, no glow.
- **Two fonts with two jobs.** Dutch text is set in Literata (a serif made
  for long reading); mark it with `lang="nl"`, and the CSS picks the font.
  The interface uses Atkinson Hyperlegible Next, made for legibility. Both
  are self-hosted (`@fontsource-variable`), so there are no requests to
  other sites. Large numbers use the serif.
- **Lists, not cards.** Group things with thin rules and space. Radius is
  6px for controls and 2px for documents. No pill badges.
- **No decoration without meaning.** No icons, dots or illustrations
  unless they carry information (✓ and ✗ do; the streak flame is filled
  while the streak is alive and an outline when it is broken; the speaker
  in the top bar shows if the answer sounds are on).
- **Answer sounds.** `Feedback` plays a short Web Audio sound when it
  appears (`src/sound.ts`), so a new exercise type gets sounds by showing
  `Feedback`. The mute choice stays in localStorage.
- **Real documents.** A reading text looks like what it is: `Passage`
  picks the look from `label` (an e-mail with a subject line, a notice, an
  advert). A new label can get its own `.passage-<label>` style.
- **English for the interface.** Labels, buttons, feedback and
  instructions are in English. The Dutch on the page is the practice
  itself, so it is clear what to read and what only runs the app (a Dutch
  interface was tried: its few words repeat and do not teach much). Real
  documents keep their Dutch parts, such as *Onderwerp* in an e-mail. An
  instruction in a set may be Dutch when it is part of the practice; add
  the English in brackets.
