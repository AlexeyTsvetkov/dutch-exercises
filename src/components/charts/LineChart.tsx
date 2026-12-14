import { useState, type PointerEvent } from "react";
import { useWidth } from "./useWidth";

export interface Series<P> {
  key: keyof P & string;
  label: string;
  /** A CSS class that sets the stroke colour. */
  className: string;
}

const H = 200;
const PAD = { top: 12, right: 96, bottom: 24, left: 36 };

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
}

function format(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", options);
}

/** Lines over days, on one axis from zero, with a label at the end of each line and a crosshair on hover. */
export function LineChart<P extends { date: string }>({ points, series, label }: { points: P[]; series: Series<P>[]; label: string }) {
  const [active, setActive] = useState<number>();
  const [ref, W] = useWidth<HTMLDivElement>();
  const max = niceMax(Math.max(...points.flatMap((p) => series.map((s) => Number(p[s.key])))));
  const x = (i: number) => PAD.left + (points.length < 2 ? 0 : (i / (points.length - 1)) * (W - PAD.left - PAD.right));
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  const last = points.length - 1;
  const ticks = [0, max / 2, max];
  const months: number[] = [];
  points.forEach((p, i) => {
    // A label at the first of each month, if it does not touch the one before.
    if ((p.date.endsWith("-01") || i === 0) && (months.length === 0 || x(i) - x(months[months.length - 1]) > 36)) months.push(i);
  });

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * W;
    const i = Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * last);
    setActive(Math.max(0, Math.min(last, i)));
  };

  // End labels: keep them apart when the lines end close together.
  const ends = series.map((s) => ({ s, y: y(Number(points[last][s.key])) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 16);

  const point = active === undefined ? undefined : points[active];
  return (
    <div className="chart" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label} onPointerMove={onMove} onPointerLeave={() => setActive(undefined)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="chart-axis" x={PAD.left - 6} y={y(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {months.map((i) => (
          <text key={i} className="chart-axis" x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : "middle"}>
            {format(points[i].date, { month: "short" })}
          </text>
        ))}
        {series.map((s) => (
          <polyline
            key={s.key}
            className={`chart-line ${s.className}`}
            points={points.map((p, i) => `${x(i)},${y(Number(p[s.key]))}`).join(" ")}
          />
        ))}
        {ends.map(({ s, y: labelY }) => (
          <text key={s.key} className="chart-end" x={x(last) + 8} y={labelY + 4}>
            <tspan className="chart-end-value">{Number(points[last][s.key])}</tspan> {s.label.toLowerCase()}
          </text>
        ))}
        {point && active !== undefined && (
          <g>
            <line className="chart-crosshair" x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} />
            {series.map((s) => (
              <circle key={s.key} className={`chart-dot ${s.className}`} cx={x(active)} cy={y(Number(point[s.key]))} r={4} />
            ))}
          </g>
        )}
      </svg>
      {point && active !== undefined && (
        <div className="chart-tooltip" style={{ left: W >= 160 ? Math.max(80, Math.min(W - 80, x(active))) : W / 2, top: 0 }}>
          <strong>{format(point.date, { day: "numeric", month: "short", year: "numeric" })}</strong>
          {series.map((s) => (
            <div key={s.key}>
              <span className={`chart-key ${s.className}`} /> {s.label}: {Number(point[s.key])}
            </div>
          ))}
        </div>
      )}
      <div className="chart-legend">
        {series.map((s) => (
          <span key={s.key}>
            <span className={`chart-key ${s.className}`} /> {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
