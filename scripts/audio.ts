// Makes the missing and stale audio clips of the listening exercises, and
// removes clips that no exercise uses. It needs `dutch-speak` from the
// dotfiles (Voxtral TTS, checked by Whisper), so it runs on the teacher's
// Mac, not in CI.
// Usage: pnpm audio [--dry-run]
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { audioDir, clipProblem, manifestPath, neededClips, readManifest } from "./clips";

const dryRun = process.argv.includes("--dry-run");
const clips = neededClips();
const manifest = readManifest();
const todo = clips.filter((clip) => clipProblem(clip, manifest));

const used = new Set(clips.map((c) => c.file));
for (const file of readdirSync(audioDir).filter((f) => f.endsWith(".mp3") && !used.has(f))) {
  console.log(`remove ${file}`);
  if (!dryRun) rmSync(join(audioDir, file));
  delete manifest[file];
}

for (const clip of todo) console.log(`make ${clip.file}: ${clip.text}`);
if (!dryRun && todo.length) {
  const tmp = mkdtempSync(join(tmpdir(), "zendutch-audio-"));
  const input = join(tmp, "texts.json");
  writeFileSync(input, JSON.stringify(todo.map((c) => ({ file: join(audioDir, c.file), text: c.text }))));
  const result = spawnSync(process.env.DUTCH_SPEAK ?? "dutch-speak", [input], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  rmSync(tmp, { recursive: true });
  if (result.error) {
    console.error(`Cannot run dutch-speak (${result.error.message}). It is in the dotfiles scripts.`);
    process.exit(1);
  }
  for (const line of result.stdout.split("\n").filter(Boolean)) {
    console.log(line);
    const ok = line.match(/^ok (.*)$/);
    const clip = ok && todo.find((c) => join(audioDir, c.file) === ok[1]);
    if (clip) manifest[clip.file] = clip.text;
  }
}

if (!dryRun) writeFileSync(manifestPath, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
const left = clips.filter((clip) => clipProblem(clip, manifest)).length;
if (!dryRun && left) {
  console.log(`${left} clips failed; change the text a little, or run again.`);
  process.exit(1);
}
