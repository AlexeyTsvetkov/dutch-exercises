import coreData from "../../vocab/core.json";
import seenData from "../../vocab/seen.json";
import { parseCoreWords, parseSeenWords } from "./vocabulary";

/** The Anki export in `vocab/seen.json`, validated and bundled at build time. */
export const ankiWords = parseSeenWords(seenData);

/** The core beginner words in `vocab/core.json`, validated and bundled at build time. */
export const coreWords = parseCoreWords(coreData);
