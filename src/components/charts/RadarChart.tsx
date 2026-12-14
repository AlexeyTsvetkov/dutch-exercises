export interface RadarAxis {
  label: string;
  /** 0 to 1, or null when there is no data yet. */
  value: number | null;
  /** The value rests on few data: a hollow point. */
  uncertain?: boolean;
}

const SIZE = 300;
const R = 92;
const C = SIZE / 2;
const RINGS = [0.25, 0.5, 0.75, 1];

/** One value per axis on a 0–100% scale. An axis without data shows a dash and counts as zero. */
export function RadarChart({ axes, label }: { axes: RadarAxis[]; label: string }) {
  const angle = (i: number) => -Math.PI / 2 + (i / axes.length) * 2 * Math.PI;
  const at = (i: number, r: number) => ({ x: C + Math.cos(angle(i)) * r, y: C + Math.sin(angle(i)) * r });
  const shape = axes.map((a, i) => at(i, (a.value ?? 0) * R));
  return (
    <div className="chart chart-radar">
      <svg viewBox={`-50 0 ${SIZE + 100} ${SIZE}`} role="img" aria-label={label}>
        {RINGS.map((ring) => (
          <polygon
            key={ring}
            className="chart-grid"
            points={axes.map((_, i) => at(i, ring * R)).map((p) => `${p.x},${p.y}`).join(" ")}
          />
        ))}
        {axes.map((_, i) => {
          const end = at(i, R);
          return <line key={i} className="chart-grid" x1={C} y1={C} x2={end.x} y2={end.y} />;
        })}
        <text className="chart-axis" x={C + 3} y={C - R * 0.5 + 3}>
          50%
        </text>
        <polygon className="radar-shape" points={shape.map((p) => `${p.x},${p.y}`).join(" ")} />
        {shape.map((p, i) => axes[i].value !== null && <circle key={i} className={`radar-dot ${axes[i].uncertain ? "radar-dot-uncertain" : ""}`} cx={p.x} cy={p.y} r={4} />)}
        {axes.map((a, i) => {
          const p = at(i, R + 18);
          const anchor = Math.abs(p.x - C) < 4 ? "middle" : p.x > C ? "start" : "end";
          return (
            <text key={a.label} className="radar-label" x={p.x} y={p.y + (p.y > C ? 12 : 0)} textAnchor={anchor}>
              {a.label}
              <tspan className="radar-value" x={p.x} dy={15}>
                {a.value === null ? "—" : `${Math.round(a.value * 100)}%`}
              </tspan>
            </text>
          );
        })}
      </svg>
    </div>
  );
}
