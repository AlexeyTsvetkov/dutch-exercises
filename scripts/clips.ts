// The audio clips the listening exercises need, and which are missing or stale.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { audioFile } from "../src/data/audio-file";
import { parseSet } from "../src/data/sets";

export const root = join(import.meta.dirname, "..");
export const audioDir = join(root, "audio");
export const manifestPath = join(audioDir, "manifest.json");

export interface Clip {
  file: string;
  text: string;
}

export function readManifest(): Record<string, string> {
  return existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};
}

/** The clips of the sets in `sets/`, or of the given set files. */
export function neededClips(files = readdirSync(join(root, "sets")).filter((f) => f.endsWith(".json"))): Clip[] {
  return files.flatMap((file) => {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(root, "sets", file), "utf8"));
    } catch {
      return [];
    }
    const { set } = parseSet(`sets/${file}`, raw);
    return (set?.exercises ?? [])
      .filter((ex) => ex.type === "listening")
      .map((ex) => ({ file: audioFile(basename(file, ".json"), ex.id), text: ex.text as string }));
  });
}

/** A clip is missing if there is no file, and stale if it was made for another text. */
export function clipProblem(clip: Clip, manifest: Record<string, string>): string | undefined {
  if (!existsSync(join(audioDir, clip.file))) return "missing";
  if (manifest[clip.file] !== clip.text) return "stale (the text changed)";
  return undefined;
}
