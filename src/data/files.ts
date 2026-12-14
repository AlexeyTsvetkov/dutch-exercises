import { parseExport, type Attempt, type ResultsExport } from "./attempts";
import { localDate } from "./stats";

export function downloadResults(attempts: Attempt[]) {
  const file: ResultsExport = { app: "oefenen", version: 1, exportedAt: new Date().toISOString(), attempts };
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `zendutch-results-${localDate(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function readResults(file: File): Promise<Attempt[]> {
  return parseExport(JSON.parse(await file.text()));
}
