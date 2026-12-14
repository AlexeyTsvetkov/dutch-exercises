import { useSyncExternalStore } from "react";
import { mergeAttempts, type Attempt } from "./attempts";

/**
 * Attempts live in localStorage, so they stay on this device and browser.
 * Export and import move them between devices and to the teacher.
 */
// The app's first name. Do not rename: the results saved in the browser are under this key.
const KEY = "oefenen.attempts.v1";
const listeners = new Set<() => void>();
let cache: Attempt[] | undefined;

function read(): Attempt[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Attempt[];
  } catch {
    cache = [];
  }
  return cache;
}

function write(attempts: Attempt[]) {
  cache = attempts;
  try {
    localStorage.setItem(KEY, JSON.stringify(attempts));
  } catch {
    // Private mode or full storage: keep the results for this session only.
  }
  listeners.forEach((listener) => listener());
}

// Keep multiple open tabs in sync so one tab does not overwrite another's new attempts.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY && event.key !== null) return;
    cache = undefined;
    listeners.forEach((listener) => listener());
  });
}

export const attemptStore = {
  all: read,
  add(attempt: Attempt) {
    write(mergeAttempts(read(), [attempt]));
  },
  /** Returns how many attempts were new. */
  import(attempts: Attempt[]): number {
    const before = read().length;
    write(mergeAttempts(read(), attempts));
    return read().length - before;
  },
  clear() {
    write([]);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useAttempts(): Attempt[] {
  return useSyncExternalStore(attemptStore.subscribe, attemptStore.all);
}
