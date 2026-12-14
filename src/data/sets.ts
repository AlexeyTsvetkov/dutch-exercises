import { z } from "zod";
import { getKind } from "../exercises/registry";
import { skills, skillSchema, type Skill } from "./skills";

const setSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "use lowercase letters, digits and dashes"),
  title: z.string().min(1),
  description: z.string().optional(),
  /** The date the set was made, YYYY-MM-DD. The list shows the newest first. */
  created: z.iso.date(),
  /** The skill of all its exercises, unless an exercise says otherwise. */
  skill: skillSchema.optional(),
  /** "exam" marks the A2 exam format. */
  tags: z.array(z.string()).default([]),
  /** Words outside the learner's list that the set uses on purpose. The vocabulary check accepts them. */
  newWords: z.array(z.string()).default([]),
  exercises: z.array(z.looseObject({ type: z.string(), id: z.string() })).min(1),
});

export interface Exercise {
  type: string;
  id: string;
  words?: string[];
  skill?: Skill;
  /** In a mix: where the exercise comes from. */
  source?: { setId: string; exerciseId: string; exam?: boolean };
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


/** The skill an exercise trains: its own, else the set's, else its type's. */
export function exerciseSkill(set: Pick<ExerciseSet, "skill">, exercise: Exercise): Skill {
  return exercise.skill ?? set.skill ?? getKind(exercise.type)?.skill ?? "vocabulary";
}

/** The skill a set is listed under: its own, else the one most of its answers train. */
export function setSkill(set: ExerciseSet): Skill {
  if (set.skill) return set.skill;
  const counts = new Map<Skill, number>();
  for (const exercise of set.exercises) {
    const n = getKind(exercise.type)?.questionCount?.(exercise) ?? 1;
    const skill = exerciseSkill(set, exercise);
    counts.set(skill, (counts.get(skill) ?? 0) + n);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || skills.indexOf(a[0]) - skills.indexOf(b[0]))[0][0];
}
