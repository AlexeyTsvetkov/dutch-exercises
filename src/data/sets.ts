import { z } from "zod";
import { getKind } from "../exercises/registry";

const setSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "use lowercase letters, digits and dashes"),
  title: z.string().min(1),
  description: z.string().optional(),
  /** The date the set was made, YYYY-MM-DD. The list shows the newest first. */
  created: z.iso.date(),
  tags: z.array(z.string()).default([]),
  exercises: z.array(z.looseObject({ type: z.string(), id: z.string() })).min(1),
});

export interface Exercise {
  type: string;
  id: string;
  words?: string[];
  [key: string]: unknown;
}

export type ExerciseSet = Omit<z.infer<typeof setSchema>, "exercises"> & { exercises: Exercise[] };

export interface LoadResult {
  sets: ExerciseSet[];
  /** One line per problem, with the file and the path inside it. */
  errors: string[];
}

function formatIssues(prefix: string, error: z.ZodError): string[] {
  return error.issues.map((issue) => `${prefix}${issue.path.length ? ` ${issue.path.join(".")}` : ""}: ${issue.message}`);
}

/** Checks each set file: the set fields, then each exercise with the schema of its type. */
export function parseSet(file: string, data: unknown): { set?: ExerciseSet; errors: string[] } {
  const parsed = setSchema.safeParse(data);
  if (!parsed.success) return { errors: formatIssues(file, parsed.error) };

  const errors: string[] = [];
  const expectedId = file.replace(/^.*\//, "").replace(/\.json$/, "");
  if (parsed.data.id !== expectedId) errors.push(`${file}: id "${parsed.data.id}" must match the file name "${expectedId}"`);

  const ids = new Set<string>();
  const exercises: Exercise[] = [];
  parsed.data.exercises.forEach((raw, i) => {
    const where = `${file} exercises.${i} (${raw.type})`;
    if (ids.has(raw.id)) errors.push(`${where}: duplicate id "${raw.id}"`);
    ids.add(raw.id);
    const kind = getKind(raw.type);
    if (!kind) {
      errors.push(`${where}: unknown type`);
      return;
    }
    const exercise = kind.schema.safeParse(raw);
    if (exercise.success) exercises.push(exercise.data as Exercise);
    else errors.push(...formatIssues(where, exercise.error));
  });

  if (errors.length) return { errors };
  return { set: { ...parsed.data, exercises }, errors };
}

export function loadSets(files: Record<string, unknown>): LoadResult {
  const sets: ExerciseSet[] = [];
  const errors: string[] = [];
  for (const [file, data] of Object.entries(files)) {
    const result = parseSet(file, data);
    if (result.set) sets.push(result.set);
    errors.push(...result.errors);
  }
  sets.sort((a, b) => b.created.localeCompare(a.created) || a.title.localeCompare(b.title));
  return { sets, errors };
}

const files = import.meta.glob("../../sets/*.json", { eager: true, import: "default" });

/** The sets in `sets/`, bundled at build time. */
export const library = loadSets(files);

export function findSet(id: string): ExerciseSet | undefined {
  return library.sets.find((set) => set.id === id);
}
