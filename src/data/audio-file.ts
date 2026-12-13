/**
 * Audio clips for listening exercises live in `audio/`, one per exercise.
 * `audio/manifest.json` records the text of each clip, so a changed text
 * shows up as a stale clip (`pnpm audio` makes them, `pnpm check-sets`
 * checks them).
 */
export function audioFile(setId: string, exerciseId: string): string {
  return `${setId}--${exerciseId}.mp3`;
}
