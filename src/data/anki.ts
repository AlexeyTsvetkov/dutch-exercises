import seenText from "../../vocab/seen.txt?raw";
import { parseSeenList } from "./vocabulary";

/** The Anki export in `vocab/seen.txt`, bundled at build time. */
export const ankiWords = parseSeenList(seenText);
