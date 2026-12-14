import { EmptyState } from "../components/EmptyState";
import { library } from "../data/library";
import { setSkill, type ExerciseSet } from "../data/sets";
import { skillLabels, skills, type Skill } from "../data/skills";
import { accuracy, lastBySet, type Tally } from "../data/stats";
import { useAttempts } from "../data/store";
import { getKind } from "../exercises/registry";
import { href } from "../router";

/** All sets, grouped by skill. With `skill`, only the sets for that skill. */
export function LibraryPage({ skill }: { skill?: Skill }) {
  const { sets, errors } = library;
  const last = lastBySet(useAttempts());
  const all = skills
    .map((skill) => ({ skill, sets: sets.filter((set) => setSkill(set) === skill) }))
    .filter((group) => group.sets.length > 0);
  const groups = skill ? all.filter((group) => group.skill === skill) : all;
  return (
    <>
      <h1 className="page-title">Exercises</h1>
      {all.length > 1 && (
        <nav className="filter" aria-label="Skill">
          <a href={href({ page: "library" })} aria-current={skill ? undefined : "page"}>
            All
          </a>
          {all.map((group) => (
            <a
              key={group.skill}
              href={href({ page: "library", skill: group.skill })}
              aria-current={group.skill === skill ? "page" : undefined}
            >
              {skillLabels[group.skill]}
            </a>
          ))}
        </nav>
      )}
      {errors.length > 0 && (
        <div className="notice-bad">
          <p>Some sets have errors and are hidden:</p>
          <ul>
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      {sets.length === 0 ? (
        <EmptyState title="No exercise sets yet">Sets appear here when they are added to the repository.</EmptyState>
      ) : (
        groups.map((group) => (
          <section key={group.skill} className="set-group">
            <h2 className="section-title">{skillLabels[group.skill]}</h2>
            <ul className="set-list">
              {group.sets.map((set) => (
                <SetRow key={set.id} set={set} last={last.get(set.id)} />
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}

function SetRow({ set, last }: { set: ExerciseSet; last?: Tally }) {
  const kinds = [...new Set(set.exercises.map((ex) => getKind(ex.type)?.label))];
  const questions = set.exercises.reduce((sum, ex) => sum + (getKind(ex.type)?.questionCount?.(ex) ?? 1), 0);
  const meta = [questions === 1 ? "1 question" : `${questions} questions`, ...kinds];
  if (set.tags.includes("exam")) meta.push("A2 exam");
  if (set.tags.includes("story")) meta.push("Story");
  return (
    <li>
      <a className="set-row" href={href({ page: "set", setId: set.id })}>
        <span className="set-head">
          <span className="set-title">{set.title}</span>
          {last ? (
            last.answers > 0 ? (
              <span className={`set-score ${accuracy(last) >= 0.8 ? "set-score-good" : ""}`} title="Last score">
                {last.correct}/{last.answers}
              </span>
            ) : (
              <span className="set-score" title="Completed">
                ✎
              </span>
            )
          ) : (
            <span className="set-new">New</span>
          )}
        </span>
        {set.description && <span className="muted">{set.description}</span>}
        <span className="set-meta">{meta.join(" · ")}</span>
      </a>
    </li>
  );
}
