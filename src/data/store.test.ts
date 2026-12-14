import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Attempt } from "./attempts";
import { attemptStore } from "./store";

const sample: Attempt = {
  id: "tab-sync-1",
  setId: "articles-01",
  setTitle: "Articles",
  startedAt: "2026-12-14T10:00:00Z",
  finishedAt: "2026-12-14T10:01:00Z",
  exercises: [{ exerciseId: "1", type: "choice", ms: 5000, items: [{ prompt: "___ huis", correct: true, given: "het", expected: "het" }] }],
};

beforeEach(() => {
  attemptStore.clear();
});

describe("attemptStore", () => {
  it("refreshes its cache and notifies listeners when another tab writes to localStorage", () => {
    const listener = vi.fn();
    const unsubscribe = attemptStore.subscribe(listener);
    expect(attemptStore.all()).toEqual([]);

    localStorage.setItem("oefenen.attempts.v1", JSON.stringify([sample]));
    window.dispatchEvent(new StorageEvent("storage", { key: "oefenen.attempts.v1" }));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(attemptStore.all()).toEqual([sample]);
    unsubscribe();
  });
});
