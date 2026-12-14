import { useRef, useState } from "react";
import { ActivityPanel } from "../components/ActivityPanel";
import { Button } from "../components/Button";
import { LineChart } from "../components/charts/LineChart";
import { RadarChart } from "../components/charts/RadarChart";
import { EmptyState } from "../components/EmptyState";
import { StatTile } from "../components/StatTile";
import { ankiWords } from "../data/anki";
import { downloadResults, readResults } from "../data/files";
import { findSet } from "../data/library";
import { accuracy, addDays, localDate, overview, REST_DAYS, SCORE_HALF_LIFE_DAYS, skillScores, weakWords } from "../data/stats";
import { attemptStore, useAttempts } from "../data/store";
import { skillLabels } from "../data/skills";
import { useToday } from "../data/useToday";
import { levelCounts, RECOGNIZED_CONTEXTS, USED_CONTEXTS, wordGrowth, wordProgress, type WordProgress } from "../data/words";
import { scored } from "../exercises/types";
import { href } from "../router";

const percent = (value: number) => `${Math.round(value * 100)}%`;

export function ResultsPage() {
  const attempts = useAttempts();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string>();
  const today = useToday();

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
      <h2 className="section-title">Words</h2>
      <div className="stat-grid stat-grid-plain">
        <StatTile label="Seen" value={String(levels.seen)} detail="in Anki" />
        <StatTile label="Recognized" value={String(levels.recognized)} detail={`correct in ${RECOGNIZED_CONTEXTS}+ exercises`} />
        <StatTile label="Used" value={String(levels.used)} detail={`written ${USED_CONTEXTS}+ times`} />
      </div>
      {growth.length > 1 && (
        <div className="growth">
          <div>
            <h3 className="chart-title">In Anki</h3>
            <LineChart label="Seen in Anki, per day" points={growth} series={[{ key: "seen", label: "Seen", className: "level-seen" }]} />
          </div>
          {appGrowth.length > 1 && (
            <div>
              <h3 className="chart-title">In the app</h3>
              <LineChart
                label="Recognized and used in the app, per day"
                points={appGrowth}
                series={[
                  { key: "recognized", label: "Recognized", className: "level-recognized" },
                  { key: "used", label: "Used", className: "level-used" },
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
        <EmptyState title="No results yet">Finish a set, and your answers appear here.</EmptyState>
        {wordsSection}
      </>
    );
  }

  const total = overview(attempts);
  const skills = skillScores(attempts, today);
  const words = weakWords(attempts).slice(0, 15);
  const recent = [...attempts].reverse().slice(0, 8);

  return (
    <>
      {header}
      {message && <p className="message">{message}</p>}

      <div className="stat-grid">
        <StatTile
          label="Correct"
          value={total.answers ? percent(accuracy(total)) : "—"}
          detail={total.answers ? `${total.correct} of ${total.answers}` : "no graded answers yet"}
        />
        <StatTile label="Exercises" value={String(total.attempts)} detail={`on ${total.days} days`} />
        <StatTile label="Time" value={`${total.minutes} min`} />
      </div>

      <section className="results-section">
        <h2 className="section-title">Activity</h2>
        <ActivityPanel attempts={attempts} today={today} />
        <p className="chart-note muted">A streak counts the days you practise. Up to {REST_DAYS} rest days in a row do not break it.</p>
      </section>

      {wordsSection}

      <section className="results-section">
        <h2 className="section-title">Skills</h2>
        <div className="skills">
          <RadarChart
            label="How you do in the exercises, per skill"
            axes={skills.map((s) => ({ label: skillLabels[s.skill], value: s.score, uncertain: s.few }))}
          />
          <table className="table">
            <thead>
              <tr>
                <th>Skill</th>
                <th className="num">Answers</th>
                <th className="num">Correct</th>
                <th className="num">Score</th>
              </tr>
            </thead>
            <tbody>
              {skills.map((s) => (
                <tr key={s.skill}>
                  <td>
                    {skillLabels[s.skill]}
                    {s.answers > 0 && s.few && <span className="skill-few muted">few answers</span>}
                  </td>
                  <td className="num">{s.answers}</td>
                  <td className="num">{s.answers ? percent(accuracy(s)) : "—"}</td>
                  <td className="num">{s.score === null ? "—" : percent(s.score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="chart-note muted">
          How you do in the exercises, not an exam level. The score starts at your overall accuracy and moves with the
          answers for the skill: recent answers count more (half after {SCORE_HALF_LIFE_DAYS} days), and an answer you wrote
          counts double one you chose. A hollow point means few recent answers.
        </p>
      </section>
      <section className="results-section">
        <h2 className="section-title">Difficult words</h2>
        {words.length === 0 ? (
          <p className="muted">No difficult words.</p>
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
                  <td>{word.lastWrong ? <span className="pill-bad">✗ wrong</span> : <span className="pill-good">✓ correct</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="results-section">
        <h2 className="section-title">Recent exercises</h2>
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

const levelNames = { seen: "seen", recognized: "recognized", used: "used" } as const;

/** The words that went a level deeper in the last 7 days. */
function DeeperWords({ words }: { words: WordProgress[] }) {
  return (
    <div className="deeper">
      <h3 className="deeper-title">Deeper this week</h3>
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
