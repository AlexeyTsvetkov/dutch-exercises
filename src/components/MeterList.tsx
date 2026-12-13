export interface Meter {
  label: string;
  /** 0 to 1. */
  value: number;
  detail: string;
}

/** Horizontal bars on one 0–100% scale, with the value written next to each. */
export function MeterList({ meters }: { meters: Meter[] }) {
  return (
    <ul className="meters">
      {meters.map((meter) => (
        <li key={meter.label} className="meter">
          <span className="meter-label">{meter.label}</span>
          <span className="meter-track">
            <span className="meter-fill" style={{ width: `${meter.value * 100}%` }} />
          </span>
          <span className="meter-value">
            {Math.round(meter.value * 100)}%<span className="muted"> · {meter.detail}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
