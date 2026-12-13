export function ProgressBar({ value, max }: { value: number; max: number }) {
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div className="progress-fill" style={{ width: `${max === 0 ? 0 : (value / max) * 100}%` }} />
    </div>
  );
}
