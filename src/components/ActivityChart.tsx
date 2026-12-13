import { accuracy, type Day } from "../data/stats";

function label(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** Answers per day. Hover or focus a day for its numbers. */
export function ActivityChart({ days }: { days: Day[] }) {
  const max = Math.max(1, ...days.map((d) => d.answers));
  return (
    <div className="activity" role="list" aria-label="Answers per day">
      {days.map((day) => {
        const text = day.answers
          ? `${label(day.date)}: ${day.answers} answers, ${Math.round(accuracy(day) * 100)}% correct`
          : `${label(day.date)}: no practice`;
        return (
          <div key={day.date} className="activity-day" role="listitem" tabIndex={0} aria-label={text}>
            <div className="activity-track">
              {day.answers > 0 && <div className="activity-bar" style={{ height: `${(day.answers / max) * 100}%` }} />}
            </div>
            <span className="activity-label" aria-hidden>
              {new Date(`${day.date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "narrow" })}
            </span>
            <span className="tooltip" aria-hidden>
              {text}
            </span>
          </div>
        );
      })}
    </div>
  );
}
