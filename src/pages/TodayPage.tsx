import { useMemo, useState } from "react";
import { ActivityPanel } from "../components/ActivityPanel";
import { EmptyState } from "../components/EmptyState";
import { Player } from "../components/Player";
import { ProgressBar } from "../components/ProgressBar";
import { library } from "../data/library";
import type { Attempt } from "../data/attempts";
import { exerciseSkill, setSkill } from "../data/sets";
import { skillLabels, skills } from "../data/skills";
import { attemptStore, useAttempts } from "../data/store";
import { GOAL_MINUTES, minutesToday, mixSet, reasonLabels, recentPractice, todayMix } from "../data/today";
import { useToday } from "../data/useToday";
import { getKind } from "../exercises/registry";
import { href } from "../router";

/** The start page: the streak and the activity graph, today's mix with the goal, and the skills to go deeper. */
export function TodayPage() {
  const attempts = useAttempts();
  const now = useToday();
  const mix = useMemo(() => todayMix(library.sets, attempts, now), [attempts, now]);
  const minutes = minutesToday(attempts, now);
  const total = Math.round(mix.reduce((sum, m) => sum + m.seconds, 0) / 60);
  const reached = minutes >= GOAL_MINUTES;
  const mixSkills = skills.filter((skill) => mix.some(({ set, exercise }) => exerciseSkill(set, exercise) === skill));

  return (
    <>
      <section className="activity-top">
        <ActivityPanel attempts={attempts} today={now} />
      </section>
      <h1 className="page-title">Today</h1>
      <section className="plan">
        {mix.length === 0 ? (
          <EmptyState title="All done">Every exercise was done in the last three days. New sets come soon.</EmptyState>
        ) : (
          <>
            <h2 className="section-title">{reached ? "One more round?" : "Your practice for today"}</h2>
            <p className="plan-size">
              {mix.length} exercises · ± {Math.max(1, total)} min
            </p>
            <p className="plan-skills muted">{mixSkills.map((skill) => skillLabels[skill]).join(", ")}</p>
            <a className="button button-primary" href={href({ page: "today" })}>
              Start
            </a>
          </>
        )}
        <div className="goal">
          <span className="muted">
            {minutes} of {GOAL_MINUTES} minutes today {reached && "✓"}
          </span>
          <ProgressBar value={Math.min(minutes, GOAL_MINUTES)} max={GOAL_MINUTES} />
        </div>
        {mix.length > 0 && (
          <details className="plan-details">
            <summary>What is in it?</summary>
            <ol className="set-list mix">
              {mix.map(({ set, exercise, reason, words }) => (
                <li key={`${set.id}/${exercise.id}`} className="mix-row">
                  <span className="mix-kind">{getKind(exercise.type)?.label}</span>
                  <span className="mix-title">{set.title}</span>
                  <span className="mix-reason">
                    {reason === "skill" ? `${skillLabels[exerciseSkill(set, exercise)].toLowerCase()}: ${reasonLabels.skill}` : reasonLabels[reason]}
                    {words.length > 0 && (
                      <span lang="nl" className="mix-words">
                        {" · "}
                        {words.slice(0, 3).join(", ")}
                        {words.length > 3 && " …"}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            <p className="footnote muted">
              The mix brings back words from a few days ago in a new context, the words that cause mistakes, and the skill
              you practised least.
            </p>
          </details>
        )}
      </section>
      <SkillList attempts={attempts} today={now} />
    </>
  );
}

/** The skills that have exercises, least practised first. Each one links to its exercises. */
function SkillList({ attempts, today }: { attempts: Attempt[]; today: Date }) {
  const practice = recentPractice(attempts, today);
  const rows = skills
    .filter((skill) => library.sets.some((set) => setSkill(set) === skill))
    .map((skill) => ({ skill, answers: practice.get(skill) ?? 0 }))
    .sort((a, b) => a.answers - b.answers);
  const max = Math.max(1, ...rows.map((row) => row.answers));
  const hasLeast = rows.length > 1 && rows[0].answers < rows[rows.length - 1].answers;
  return (
    <section className="results-section">
      <h2 className="section-title">Skills</h2>
      <ul className="set-list">
        {rows.map((row, i) => (
          <li key={row.skill}>
            <a className="skill-row" href={href({ page: "library", skill: row.skill })}>
              <span className="skill-name">{skillLabels[row.skill]}</span>
              <span className="skill-bar" aria-hidden>
                <span style={{ width: `${(row.answers / max) * 100}%` }} />
              </span>
              <span className="skill-count muted">
                {row.answers} {row.answers === 1 ? "answer" : "answers"}
                {i === 0 && hasLeast && <span className="skill-least"> · least practised</span>}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="footnote muted">Answers in the last 14 days.</p>
    </section>
  );
}

/** Plays today's mix. The mix is fixed while playing; clicking Again generates a fresh mix. */
export function TodayPlayPage() {
  const [round, setRound] = useState(0);
  const [set, setSet] = useState(() => mixSet(todayMix(library.sets, attemptStore.all(), new Date())));
  const restart = () => {
    setSet(mixSet(todayMix(library.sets, attemptStore.all(), new Date())));
    setRound((r) => r + 1);
  };
  if (set.exercises.length === 0) {
    return (
      <EmptyState title="All done">
        <a href={href({ page: "home" })}>Today</a>
      </EmptyState>
    );
  }
  return (
    <>
      <h1 className="page-title">Today</h1>
      <Player key={round} set={set} onFinish={attemptStore.add} onRestart={restart} back={{ label: "Today", href: href({ page: "home" }) }} />
    </>
  );
}
