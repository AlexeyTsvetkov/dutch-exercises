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

  it("starts the audio on the first click and waits for a suspended context", async () => {
    vi.resetModules();
    let resume = () => {};
    const node = () => new Proxy({}, { get: (_, key) => (key === "connect" ? () => node() : () => {}) });
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
    const created: { state: string; oscillators: number }[] = [];
    class FakeContext {
      state = "suspended";
      currentTime = 0;
      sampleRate = 8000;
      destination = node();
      oscillators = 0;
      constructor() {
        created.push(this);
      }
      resume() {
        return new Promise<void>((done) => {
          resume = () => {
            this.state = "running";
            done();
          };
        });
      }
      createBuffer = () => ({ getChannelData: () => new Float32Array(1) });
      createBufferSource = () => ({ connect() {}, start() {} });
      createGain = () => ({ ...node(), connect: () => node(), gain: param() });
      createConvolver = () => ({ connect: () => node() });
      createBiquadFilter = () => ({ connect: () => node(), frequency: param(), Q: param() });
      createOscillator = () => {
        this.oscillators++;
        return { connect: () => node(), start() {}, stop() {}, type: "", frequency: param(), detune: param() };
      };
    }
    vi.stubGlobal("AudioContext", FakeContext);
    const sound = await import("./sound");

    window.dispatchEvent(new Event("pointerdown"));
    // The last context is the one of the fresh module; the module imported above also listens.
    const ctx = created.at(-1)!;
    expect(ctx).toBeDefined();

    sound.playAnswer(false);
    expect(ctx.oscillators).toBe(0);
    resume();
    await Promise.resolve();
    await Promise.resolve();
    expect(ctx.oscillators).toBeGreaterThan(0);
  });
});
