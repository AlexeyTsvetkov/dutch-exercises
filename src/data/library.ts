import { loadSets, type ExerciseSet } from "./sets";

const files = import.meta.glob("../../sets/*.json", { eager: true, import: "default" });

/** The sets in `sets/`, bundled at build time. */
export const library = loadSets(files);

export function findSet(id: string): ExerciseSet | undefined {
  return library.sets.find((set) => set.id === id);
}
