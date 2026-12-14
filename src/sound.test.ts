import { afterEach, describe, expect, it, vi } from "vitest";
import { isMuted, playAnswer, setMuted } from "./sound";

describe("sound", () => {
  afterEach(() => {
    setMuted(false);
    vi.unstubAllGlobals();
  });

  it("remembers the mute choice", () => {
    setMuted(true);
    expect(isMuted()).toBe(true);
    expect(localStorage.getItem("zendutch.muted")).toBe("1");
    setMuted(false);
    expect(isMuted()).toBe(false);
  });

  it("plays nothing when muted", () => {
    const AudioContext = vi.fn();
    vi.stubGlobal("AudioContext", AudioContext);
    setMuted(true);
    playAnswer(true);
    expect(AudioContext).not.toHaveBeenCalled();
  });
});
