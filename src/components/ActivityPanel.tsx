import type { Attempt } from "../data/attempts";
import { activity, REST_DAYS, streak } from "../data/stats";
import { Heatmap } from "./charts/Heatmap";

/** A flame (after Lucide's "flame", ISC licence). Filled while the streak is alive, an outline when it is broken. */
function Flame({ alive }: { alive: boolean }) {
  return (
    <svg className={`flame ${alive ? "flame-alive" : ""}`} viewBox="0 0 24 24" aria-hidden>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
  );
}

/** The streak and the activity graph side by side: how regular the practice is. */
export function ActivityPanel({ attempts, today }: { attempts: Attempt[]; today: Date }) {
  const run = streak(attempts, today);
  const alive = run.days > 0;
  const status = run.practisedToday
    ? "vandaag geoefend ✓"
    : !alive
      ? "begin vandaag een nieuwe reeks"
      : run.restLeft === 0
        ? "oefen vandaag!"
        : `nog ${run.restLeft} rustdag${run.restLeft === 1 ? "" : "en"}`;
  return (
    <div className="activity-panel">
      <div className="streak" title={`Up to ${REST_DAYS} rest days in a row do not break a streak.`}>
        <Flame alive={alive} />
        <div>
          <p className="streak-days">
            {run.days} <span>{run.days === 1 ? "dag" : "dagen"}</span>
          </p>
          <p className="streak-status">{status}</p>
          <p className="streak-longest muted">langste reeks: {run.longest}</p>
        </div>
      </div>
      <Heatmap days={activity(attempts, today, 52)} />
    </div>
  );
}
