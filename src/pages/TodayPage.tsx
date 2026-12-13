import { useMemo, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { Player } from "../components/Player";
import { ProgressBar } from "../components/ProgressBar";
import { library } from "../data/library";
import { exerciseSkill } from "../data/sets";
import { skillLabels } from "../data/skills";
import { streak } from "../data/stats";
import { attemptStore, useAttempts } from "../data/store";
import { GOAL_MINUTES, minutesToday, mixSet, reasonLabels, todayMix } from "../data/today";
import { getKind } from "../exercises/registry";
import { href } from "../router";

/** The start page: today's goal, the streak, and a short mix to begin with. */
export function TodayPage() {
  const attempts = useAttempts();
  const [now] = useState(() => new Date());
  const mix = useMemo(() => todayMix(library.sets, attempts, now), [attempts, now]);
  const minutes = minutesToday(attempts, now);
  const run = streak(attempts, now);
  const total = Math.round(mix.reduce((sum, m) => sum + m.seconds, 0) / 60);
  const reached = minutes >= GOAL_MINUTES;

  return (
    <>
      <h1 className="page-title">Vandaag</h1>
      <section className="goal">
        <div className="goal-head">
          <span>
            <strong>{minutes}</strong> van {GOAL_MINUTES} minuten {reached && "✓"}
          </span>
          <span className="muted">
            Reeks: {run.days} {run.days === 1 ? "dag" : "dagen"}
          </span>
        </div>
        <ProgressBar value={Math.min(minutes, GOAL_MINUTES)} max={GOAL_MINUTES} />
      </section>

      {mix.length === 0 ? (
        <EmptyState title="Alles gedaan">Every exercise was done in the last three days. New sets come soon.</EmptyState>
      ) : (
        <section>
          <h2 className="section-title">{reached ? "Nog een ronde?" : "Jouw oefening voor vandaag"}</h2>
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
          <div className="mix-start">
            <a className="button button-primary" href={href({ page: "today" })}>
              Beginnen
            </a>
            <span className="muted">
              {mix.length} oefeningen, ± {Math.max(1, total)} min
            </span>
          </div>
          <p className="footnote muted">
            The mix brings back words from a few days ago in a new context, the words that cause mistakes, and the skill you
            practised least. The full list is under <a href={href({ page: "library" })}>Oefeningen</a>.
          </p>
        </section>
      )}
    </>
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
