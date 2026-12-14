import { useSyncExternalStore } from "react";

/**
 * A fanfare for right answers and a sad trombone for wrong ones, made with Web Audio,
 * so the app needs no sound files. The mute choice stays in this browser.
 */
const KEY = "zendutch.muted";
const listeners = new Set<() => void>();
let muted = read();
let context: AudioContext | undefined;
let destination: AudioNode | undefined;

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    // Private mode: the choice lasts until the page closes.
  }
  for (const listener of listeners) listener();
}

export function useMuted(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isMuted,
  );
}

/** The context and its output: the dry sound plus a small room, so the tones sound less like a test signal. */
function output(): { ctx: AudioContext; out: AudioNode } {
  if (!context) {
    const ctx = new AudioContext();
    const out = ctx.createGain();
    const room = ctx.createConvolver();
    const length = Math.round(ctx.sampleRate * 0.9);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    }
    room.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.18;
    out.connect(ctx.destination);
    out.connect(room).connect(wet).connect(ctx.destination);
    context = ctx;
    destination = out;
  }
  return { ctx: context, out: destination! };
}

/**
 * Safari starts audio only inside a click or a key press, but the answer sound
 * plays later, from an effect. So the first gesture on the page starts the context.
 */
function unlock() {
  if (muted || typeof AudioContext === "undefined") return;
  try {
    const { ctx } = output();
    if (ctx.state === "suspended") void ctx.resume();
    // Older iOS also wants a sound inside the gesture: one silent sample.
    const silence = ctx.createBufferSource();
    silence.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    silence.connect(ctx.destination);
    silence.start();
    if (ctx.state === "running") {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    }
  } catch {
    // No audio on this device.
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
}

/** A short sine ping with a fade, for the sparkles. */
function ping(ctx: AudioContext, out: AudioNode, freq: number, start: number, length: number, volume: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(out);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

interface BrassOptions {
  volume?: number;
  /** The pitch to bend to. */
  to?: number;
  /** Vibrato depth in cents, growing over the note. */
  vibrato?: number;
  /** The filter cutoff: lower is darker, like a trombone. */
  bright?: number;
}

/** A brass voice: two detuned saws through a filter that opens like a breath. */
function brass(ctx: AudioContext, out: AudioNode, freq: number, start: number, length: number, options: BrassOptions = {}) {
  const { volume = 0.12, to = freq, vibrato = 0, bright = 2600 } = options;
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 2;
  filter.frequency.setValueAtTime(300, start);
  filter.frequency.exponentialRampToValueAtTime(bright, start + 0.06);
  filter.frequency.exponentialRampToValueAtTime(bright * 0.6, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.03);
  gain.gain.setValueAtTime(volume, start + length * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  filter.connect(gain).connect(out);
  for (const detune of [-7, 7]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.detune.value = detune;
    osc.frequency.setValueAtTime(freq, start);
    if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, start + length * 0.8);
    if (vibrato) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 6;
      depth.gain.setValueAtTime(0, start);
      depth.gain.linearRampToValueAtTime(vibrato, start + length * 0.5);
      lfo.connect(depth).connect(osc.detune);
      lfo.start(start);
      lfo.stop(start + length + 0.05);
    }
    osc.connect(filter);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }
}

/** "Ta-daa!": a pickup note, a bright C major chord, and sparkles on top. */
function tada(ctx: AudioContext, out: AudioNode, start: number) {
  brass(ctx, out, 392, start, 0.11, { volume: 0.1 });
  for (const freq of [523.25, 659.25, 783.99]) brass(ctx, out, freq, start + 0.12, 0.7, { volume: 0.07, bright: 3200 });
  [2093, 2637, 3136, 4186].forEach((freq, i) => ping(ctx, out, freq, start + 0.14 + i * 0.05, 0.35, 0.04));
}

/** The sad trombone, "wah wah wah waaah": falling half steps, the last one long and wobbly. */
function sadTrombone(ctx: AudioContext, out: AudioNode, start: number) {
  const notes = [196, 185, 174.61, 164.81];
  notes.forEach((freq, i) => {
    const last = i === notes.length - 1;
    brass(ctx, out, freq, start + i * 0.32, last ? 0.9 : 0.28, { volume: 0.13, bright: 1100, vibrato: last ? 35 : 0, to: last ? freq * 0.97 : freq });
  });
}

/** A fanfare for a right answer, the sad trombone for a wrong one. */
export function playAnswer(correct: boolean) {
  if (muted || typeof AudioContext === "undefined") return;
  try {
    const { ctx, out } = output();
    const play = () => {
      const start = ctx.currentTime + 0.02;
      if (correct) tada(ctx, out, start);
      else sadTrombone(ctx, out, start);
    };
    // A suspended context keeps its clock still, so wait until it runs.
    if (ctx.state === "suspended") ctx.resume().then(play, () => {});
    else play();
  } catch {
    // No audio on this device: the feedback on screen is enough.
  }
}
