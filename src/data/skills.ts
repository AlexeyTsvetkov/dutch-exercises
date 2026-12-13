import { z } from "zod";

/** What an exercise trains. The order is the order on the home page. */
export const skills = ["reading", "listening", "writing", "grammar", "vocabulary"] as const;
export type Skill = (typeof skills)[number];
export const skillSchema = z.enum(skills);

export const skillLabels: Record<Skill, string> = {
  reading: "Lezen",
  listening: "Luisteren",
  writing: "Schrijven",
  grammar: "Grammatica",
  vocabulary: "Woordenschat",
};
