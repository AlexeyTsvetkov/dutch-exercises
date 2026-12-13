import { choiceKind } from "./choice";
import { clozeKind } from "./cloze";
import { dialogueKind } from "./dialogue";
import { listeningKind } from "./listening";
import { matchKind } from "./match";
import { orderKind } from "./order";
import { readingKind } from "./reading";
import { typedKind } from "./typed";
import { writingKind } from "./writing";
import type { ExerciseKind } from "./types";

/** All exercise types. To add one, write a kind (schema + view) and list it here. */
// oxlint-disable-next-line typescript/no-explicit-any -- each kind checks its own type
export const exerciseKinds: ExerciseKind<any>[] = [choiceKind, typedKind, readingKind, orderKind, clozeKind, matchKind, dialogueKind, listeningKind, writingKind];

const byType = new Map(exerciseKinds.map((kind) => [kind.type, kind]));

export function getKind(type: string): ExerciseKind<{ type: string; id: string }> | undefined {
  return byType.get(type);
}
