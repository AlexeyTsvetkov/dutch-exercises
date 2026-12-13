import { useRef, useState } from "react";
import { Button } from "../components/Button";
import { Heatmap } from "../components/charts/Heatmap";
import { LineChart } from "../components/charts/LineChart";
import { RadarChart } from "../components/charts/RadarChart";
import { EmptyState } from "../components/EmptyState";
import { StatTile } from "../components/StatTile";
import { ankiWords } from "../data/anki";
import { downloadResults, readResults } from "../data/files";
import { findSet } from "../data/library";
import { accuracy, activity, addDays, bySkill, localDate, overview, REST_DAYS, streak, weakWords } from "../data/stats";
import { attemptStore, useAttempts } from "../data/store";
import { skillLabels } from "../data/skills";
import { levelCounts, RECOGNIZED_CONTEXTS, USED_CONTEXTS, wordGrowth, wordProgress, type WordProgress } from "../data/words";
import { scored } from "../exercises/types";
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
      <h1 className="page-title">Resultaten</h1>
      {actions}
    </div>
  );

  const anki = ankiWords.filter((w) => !w.form);
  const progress = wordProgress(attempts);
  const levels = levelCounts(
    progress,
    anki.map((w) => w.word),
  );
  const growth = wordGrowth(progress, anki, localDate(today));
  // The app lines on their own scale: next to hundreds of Anki words they would stay flat at zero.
  const firstPractice = attempts.length ? localDate(attempts.reduce((a, b) => (a.finishedAt < b.finishedAt ? a : b)).finishedAt) : undefined;
  const appGrowth = firstPractice ? growth.filter((p) => p.date >= firstPractice) : [];
  const weekAgo = addDays(localDate(today), -6);
  const deeper = [...progress.values()]
    .filter((p) => (p.usedOn ?? "") >= weekAgo || (p.recognizedOn ?? "") >= weekAgo)
    .sort((a, b) => Number(b.level === "used") - Number(a.level === "used") || a.word.localeCompare(b.word));

  const wordsSection = (
    <section className="results-section">
      <h2 className="section-title">Woorden</h2>
      <div className="stat-grid stat-grid-plain">
        <StatTile label="Gezien" value={String(levels.seen)} detail="in Anki" />
        <StatTile label="Herkend" value={String(levels.recognized)} detail={`goed in ${RECOGNIZED_CONTEXTS}+ oefeningen`} />
        <StatTile label="Gebruikt" value={String(levels.used)} detail={`${USED_CONTEXTS}+ keer zelf geschreven`} />
      </div>
      {growth.length > 1 && (
        <div className="growth">
          <div>
            <h3 className="chart-title">In Anki</h3>
            <LineChart label="Gezien in Anki, per dag" points={growth} series={[{ key: "seen", label: "Gezien", className: "level-seen" }]} />
          </div>
          {appGrowth.length > 1 && (
            <div>
              <h3 className="chart-title">In de app</h3>
              <LineChart
                label="Herkend en gebruikt in de app, per dag"
                points={appGrowth}
                series={[
                  { key: "recognized", label: "Herkend", className: "level-recognized" },
                  { key: "used", label: "Gebruikt", className: "level-used" },
                ]}
              />
            </div>
          )}
        </div>
      )}
      {deeper.length > 0 && <DeeperWords words={deeper} />}
    </section>
  );

  if (attempts.length === 0) {
    return (
      <>
        {header}
        {message && <p className="message">{message}</p>}
        <EmptyState title="Nog geen resultaten">Finish a set, and your answers appear here.</EmptyState>
        {wordsSection}
      </>
    );
  }

  const total = overview(attempts);
  const run = streak(attempts, today);
  const skills = bySkill(attempts);
  const words = weakWords(attempts).slice(0, 15);
  const recent = [...attempts].reverse().slice(0, 8);

  return (
    <>
      {header}
      {message && <p className="message">{message}</p>}

      <div className="stat-grid">
        <StatTile
          label="Reeks"
          value={`${run.days} ${run.days === 1 ? "dag" : "dagen"}`}
          detail={run.practisedToday ? "vandaag geoefend ✓" : run.days === 0 ? `langste: ${run.longest}` : run.restLeft === 0 ? "oefen vandaag" : `nog ${run.restLeft} rustdag${run.restLeft === 1 ? "" : "en"}`}
        />
        <StatTile label="Goed" value={percent(accuracy(total))} detail={`${total.correct} van ${total.answers}`} />
        <StatTile label="Oefeningen" value={String(total.attempts)} detail={`op ${total.days} dagen`} />
        <StatTile label="Tijd" value={`${total.minutes} min`} />
      </div>

      <section className="results-section">
        <h2 className="section-title">Activiteit</h2>
        <Heatmap days={activity(attempts, today, 52)} />
        <p className="chart-note muted">
          A streak counts the days you practise. Up to {REST_DAYS} rest days in a row do not break it. Longest streak:{" "}
          {run.longest} {run.longest === 1 ? "day" : "days"}.
        </p>
      </section>

      {wordsSection}

      <section className="results-section">
        <h2 className="section-title">Vaardigheden</h2>
        <div className="skills">
          <RadarChart
            label="Goed per vaardigheid"
            axes={skills.map((s) => ({ label: skillLabels[s.skill], value: s.answers ? accuracy(s) : null }))}
          />
          <table className="table">
            <thead>
              <tr>
                <th>Vaardigheid</th>
                <th className="num">Antwoorden</th>
                <th className="num">Goed</th>
              </tr>
            </thead>
            <tbody>
              {skills.map((s) => (
                <tr key={s.skill}>
                  <td>{skillLabels[s.skill]}</td>
                  <td className="num">{s.answers}</td>
                  <td className="num">{s.answers ? percent(accuracy(s)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="results-section">
        <h2 className="section-title">Moeilijke woorden</h2>
        {words.length === 0 ? (
          <p className="muted">Geen moeilijke woorden.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Woord</th>
                <th>Fout</th>
                <th>Laatste antwoord</th>
              </tr>
            </thead>
            <tbody>
              {words.map((word) => (
                <tr key={word.word}>
                  <td lang="nl">{word.word}</td>
                  <td className="num">
                    {word.wrong} van {word.answers}
                  </td>
                  <td>{word.lastWrong ? <span className="pill-bad">✗ fout</span> : <span className="pill-good">✓ goed</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="results-section">
        <h2 className="section-title">Laatste oefeningen</h2>
        <ul className="recent">
          {recent.map((attempt) => {
            const items = scored(attempt.exercises.flatMap((e) => e.items));
            const correct = items.filter((i) => i.correct).length;
            return (
              <li key={attempt.id}>
                <a href={attempt.setId === "today" ? href({ page: "home" }) : href({ page: "set", setId: attempt.setId })}>{findSet(attempt.setId)?.title ?? attempt.setTitle}</a>
                <span className="muted">{localDate(attempt.finishedAt)}</span>
                <span className="num">
                  {items.length ? `${correct} / ${items.length}` : "✎"}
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

const levelNames = { seen: "gezien", recognized: "herkend", used: "gebruikt" } as const;

/** The words that went a level deeper in the last 7 days. */
function DeeperWords({ words }: { words: WordProgress[] }) {
  return (
    <div className="deeper">
      <h3 className="deeper-title">Deze week dieper</h3>
      <ul className="deeper-list">
        {words.map((w) => (
          <li key={w.word}>
            <span lang="nl">{w.word}</span> <span className="deeper-level">→ {levelNames[w.level]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
