import { useEffect, useState } from "react";

function format(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Counts up from mount; turns red after the limit. It only informs, it never stops the learner. */
export function Stopwatch({ limitMinutes, stopped }: { limitMinutes: number; stopped: boolean }) {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(start);
  useEffect(() => {
    if (stopped) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [stopped]);
  const elapsed = Math.floor((now - start) / 1000);
  const over = elapsed > limitMinutes * 60;
  return (
    <span className={`stopwatch ${over ? "stopwatch-over" : ""}`} aria-label="Time">
      {format(elapsed)} / {format(limitMinutes * 60)}
    </span>
  );
}
