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
import { getKind } from "../exercises/registry";
import { href } from "../router";

/** The start page: the streak and the activity graph, today's mix with the goal, and the skills to go deeper. */
export function TodayPage() {
  const attempts = useAttempts();
  const [now] = useState(() => new Date());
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
      <h1 className="page-title">Vandaag</h1>
      <section className="plan">
        {mix.length === 0 ? (
          <EmptyState title="Alles gedaan">Every exercise was done in the last three days. New sets come soon.</EmptyState>
        ) : (
          <>
            <h2 className="section-title">{reached ? "Nog een ronde?" : "Jouw oefening voor vandaag"}</h2>
            <p className="plan-size">
              {mix.length} oefeningen · ± {Math.max(1, total)} min
            </p>
            <p className="plan-skills muted">{mixSkills.map((skill) => skillLabels[skill]).join(", ")}</p>
            <a className="button button-primary" href={href({ page: "today" })}>
              Beginnen
            </a>
          </>
        )}
        <div className="goal">
          <span className="muted">
            {minutes} van {GOAL_MINUTES} minuten {reached && "✓"}
          </span>
          <ProgressBar value={Math.min(minutes, GOAL_MINUTES)} max={GOAL_MINUTES} />
        </div>
        {mix.length > 0 && (
          <details className="plan-details">
            <summary>Wat zit erin?</summary>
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
  return (
    <section className="results-section">
      <h2 className="section-title">Vaardigheden</h2>
      <ul className="set-list">
        {rows.map((row, i) => (
          <li key={row.skill}>
            <a className="skill-row" href={href({ page: "library", skill: row.skill })}>
              <span className="skill-name">{skillLabels[row.skill]}</span>
              <span className="skill-bar" aria-hidden>
                <span style={{ width: `${(row.answers / max) * 100}%` }} />
              </span>
              <span className="skill-count muted">
                {row.answers} {row.answers === 1 ? "antwoord" : "antwoorden"}
                {i === 0 && <span className="skill-least"> · minst geoefend</span>}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="footnote muted">Answers in the last 14 days.</p>
    </section>
  );
}

/** Plays today's mix. The mix is fixed when the page opens, so it does not change while the learner plays. */
export function TodayPlayPage() {
  const [set] = useState(() => mixSet(todayMix(library.sets, attemptStore.all(), new Date())));
  if (set.exercises.length === 0) {
    return (
      <EmptyState title="Alles gedaan">
        <a href={href({ page: "home" })}>Vandaag</a>
      </EmptyState>
    );
  }
  return (
    <>
      <h1 className="page-title">Vandaag</h1>
      <Player set={set} onFinish={attemptStore.add} back={{ label: "Vandaag", href: href({ page: "home" }) }} />
    </>
  );
}
