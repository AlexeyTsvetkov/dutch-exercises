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
  const daySummary = (d: Day) =>
    d.answers && d.written
      ? `${d.answers} answers (${Math.round(accuracy(d) * 100)}% correct), ${d.written} ${d.written === 1 ? "text" : "texts"}`
      : d.answers
        ? `${d.answers} answers, ${Math.round(accuracy(d) * 100)}% correct`
        : d.written
          ? `${d.written} ${d.written === 1 ? "text" : "texts"} written`
          : "no practice";
  const tooltipLeft = active === undefined ? 0 : width >= 180 ? Math.max(90, Math.min(width - 90, at(active).x + CELL / 2)) : width / 2;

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
            tabIndex={0}
            role="button"
            aria-label={`${format(d.date, { weekday: "short", day: "numeric", month: "short" })}: ${daySummary(d)}`}
            className={`heat heat-${level(d.answers + (d.written ?? 0))} ${i === active ? "heat-active" : ""}`}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(undefined)}
            onClick={() => setActive((cur) => (cur === i ? undefined : i))}
          />
        ))}
      </svg>
      {day && active !== undefined && (
        <div className="chart-tooltip" style={{ left: tooltipLeft, top: at(active).y }}>
          <strong>{format(day.date, { weekday: "short", day: "numeric", month: "short" })}</strong>
          <br />
          {daySummary(day)}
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
