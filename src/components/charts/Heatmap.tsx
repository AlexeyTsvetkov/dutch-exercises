import { useState } from "react";
import { accuracy, type Day } from "../../data/stats";
import { useWidth } from "./useWidth";

/** Answers a day for each colour step; the steps are fixed, so a colour means the same every week. */
const STEPS = [1, 10, 25, 50];
const CELL = 14;
const GAP = 3;
const LEFT = 22;
const TOP = 16;
const ROW_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

function level(answers: number): number {
  return STEPS.filter((step) => answers >= step).length;
}

function format(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", options);
}

/** Practice per day like a GitHub contribution graph: one column per week, Monday on top. It shows as many weeks as fit. */
export function Heatmap({ days: allDays }: { days: Day[] }) {
  const [active, setActive] = useState<number>();
  const [ref, available] = useWidth<HTMLDivElement>();
  const fit = Math.max(4, Math.floor((available - LEFT) / (CELL + GAP)));
  const weeks = Math.min(Math.ceil(allDays.length / 7), fit);
  const days = allDays.slice(allDays.length - weeks * 7);
  const width = LEFT + weeks * (CELL + GAP);
  const height = TOP + 7 * (CELL + GAP);
  const at = (i: number) => ({ x: LEFT + Math.floor(i / 7) * (CELL + GAP), y: TOP + (i % 7) * (CELL + GAP) });
  const day = active === undefined ? undefined : days[active];

  return (
    <div className="chart" ref={ref}>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label="Answers per day" onMouseLeave={() => setActive(undefined)}>
        {days.map((d, i) =>
          i % 7 === 0 && d.date.slice(8) <= "07" ? (
            <text key={`m${d.date}`} className="chart-axis" x={at(i).x} y={10}>
              {format(d.date, { month: "short" })}
            </text>
          ) : null,
        )}
        {ROW_LABELS.map((label, row) => (
          <text key={row} className="chart-axis" x={0} y={TOP + row * (CELL + GAP) + CELL - 2}>
            {label}
          </text>
        ))}
        {days.map((d, i) => (
          <rect
            key={d.date}
            {...at(i)}
            width={CELL}
            height={CELL}
            rx={2}
            className={`heat heat-${level(d.answers + (d.written ?? 0))} ${i === active ? "heat-active" : ""}`}
            onMouseEnter={() => setActive(i)}
          />
        ))}
      </svg>
      {day && active !== undefined && (
        <div className="chart-tooltip" style={{ left: at(active).x + CELL / 2, top: at(active).y }}>
          <strong>{format(day.date, { weekday: "short", day: "numeric", month: "short" })}</strong>
          <br />
          {day.answers && day.written
            ? `${day.answers} answers (${Math.round(accuracy(day) * 100)}% correct), ${day.written} ${day.written === 1 ? "text" : "texts"}`
            : day.answers
              ? `${day.answers} answers, ${Math.round(accuracy(day) * 100)}% correct`
              : day.written
                ? `${day.written} ${day.written === 1 ? "text" : "texts"} written`
                : "no practice"}
        </div>
      )}
      <div className="chart-legend" aria-hidden>
        less
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={`heat-swatch heat-${l}`} />
        ))}
        more
      </div>
    </div>
  );
}
