import { audioFile } from "./audio-file";

const clips = import.meta.glob("../../audio/*.mp3", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const urls = new Map(Object.entries(clips).map(([path, url]) => [path.replace(/^.*\//, ""), url]));

/** The bundled clip of a listening exercise. */
export function audioUrl(setId: string, exerciseId: string): string | undefined {
  return urls.get(audioFile(setId, exerciseId));
}
