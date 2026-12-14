import { useSyncExternalStore } from "react";

/**
 * Short sounds for right and wrong answers. They are made with Web Audio,
 * so the app needs no sound files. The mute choice stays in this browser.
 */
const KEY = "zendutch.muted";
const listeners = new Set<() => void>();
let muted = read();
let context: AudioContext | undefined;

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

/** One soft note: a quick rise, then a fade. */
function note(ctx: AudioContext, type: OscillatorType, from: number, to: number, start: number, length: number, volume: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

/** A rising two-note chime for a right answer, a low falling tone for a wrong one. */
export function playAnswer(correct: boolean) {
  if (muted || typeof AudioContext === "undefined") return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    const now = context.currentTime;
    if (correct) {
      note(context, "sine", 659, 659, now, 0.12, 0.18);
      note(context, "sine", 988, 988, now + 0.09, 0.22, 0.16);
    } else {
      note(context, "triangle", 220, 165, now, 0.28, 0.2);
    }
  } catch {
    // No audio on this device: the feedback on screen is enough.
  }
}
