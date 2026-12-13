import { useRef, useState } from "react";
import { ActivityChart } from "../components/ActivityChart";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { MeterList } from "../components/MeterList";
import { StatTile } from "../components/StatTile";
import { downloadResults, readResults } from "../data/files";
import { accuracy, byType, daily, localDate, overview, weakWords } from "../data/stats";
import { attemptStore, useAttempts } from "../data/store";
import { getKind } from "../exercises/registry";
import { href } from "../router";

const percent = (value: number) => `${Math.round(value * 100)}%`;

export function ResultsPage() {
  const attempts = useAttempts();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string>();
  const [today] = useState(() => new Date());

  const importFile = async (file: File) => {
    try {
      const added = attemptStore.import(await readResults(file));
      setMessage(`Imported ${added} new ${added === 1 ? "attempt" : "attempts"}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  };

  const actions = (
    <div className="results-actions">
      <Button variant="secondary" onClick={() => fileInput.current?.click()}>
        Import
      </Button>
      <Button disabled={attempts.length === 0} onClick={() => downloadResults(attempts)}>
        Export
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void importFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );

  const header = (
    <div className="page-header">
      <h1 className="page-title">Results</h1>
      {actions}
    </div>
  );

  if (attempts.length === 0) {
    return (
      <>
        {header}
        {message && <p className="message">{message}</p>}
        <EmptyState title="No results yet">Finish a set, and your answers appear here.</EmptyState>
      </>
    );
  }

  const total = overview(attempts);
  const words = weakWords(attempts).slice(0, 15);
  const recent = [...attempts].reverse().slice(0, 8);

  return (
    <>
      {header}
      {message && <p className="message">{message}</p>}

      <div className="stat-grid">
        <StatTile label="Correct" value={percent(accuracy(total))} detail={`${total.correct} of ${total.answers} answers`} />
        <StatTile label="Sets done" value={String(total.attempts)} />
        <StatTile label="Days" value={String(total.days)} detail="with practice" />
        <StatTile label="Time" value={`${total.minutes} min`} />
      </div>

      <section className="card results-section">
        <h2 className="section-title">Last 14 days</h2>
        <ActivityChart days={daily(attempts, today)} />
      </section>

      <section className="card results-section">
        <h2 className="section-title">Correct by exercise type</h2>
        <MeterList
          meters={byType(attempts).map((t) => ({
            label: getKind(t.type)?.label ?? t.type,
            value: accuracy(t),
            detail: `${t.answers} answers`,
          }))}
        />
      </section>

      <section className="card results-section">
        <h2 className="section-title">Words to practise</h2>
        {words.length === 0 ? (
          <p className="muted">No word is causing mistakes now.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Word</th>
                <th>Wrong</th>
                <th>Last answer</th>
              </tr>
            </thead>
            <tbody>
              {words.map((word) => (
                <tr key={word.word}>
                  <td lang="nl">{word.word}</td>
                  <td className="num">
                    {word.wrong} of {word.answers}
                  </td>
                  <td>{word.lastWrong ? <span className="pill-bad">✗ wrong</span> : <span className="pill-good">✓ right</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card results-section">
        <h2 className="section-title">Recent sets</h2>
        <ul className="recent">
          {recent.map((attempt) => {
            const items = attempt.exercises.flatMap((e) => e.items);
            const correct = items.filter((i) => i.correct).length;
            return (
              <li key={attempt.id}>
                <a href={href({ page: "set", setId: attempt.setId })}>{attempt.setTitle}</a>
                <span className="muted">{localDate(attempt.finishedAt)}</span>
                <span className="num">
                  {correct} / {items.length}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="footnote muted">
        Results are saved in this browser only. Export them to move them to another device or to share them with your
        teacher.{" "}
        <button
          type="button"
          className="link-button"
          onClick={() => {
            if (confirm("Delete all results in this browser?")) attemptStore.clear();
          }}
        >
          Delete all results
        </button>
      </p>
    </>
  );
}
