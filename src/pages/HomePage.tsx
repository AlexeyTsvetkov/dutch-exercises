import { EmptyState } from "../components/EmptyState";
import { library } from "../data/library";
import { accuracy, lastBySet } from "../data/stats";
import { useAttempts } from "../data/store";
import { getKind } from "../exercises/registry";
import { href } from "../router";

export function HomePage() {
  const { sets, errors } = library;
  const last = lastBySet(useAttempts());
  return (
    <>
      <h1 className="page-title">Practice</h1>
      {errors.length > 0 && (
        <div className="card notice-bad">
          <p className="section-title">Some sets have errors and are hidden</p>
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
        <ul className="set-list">
          {sets.map((set) => {
            const kinds = [...new Set(set.exercises.map((ex) => getKind(ex.type)?.label))];
            const stat = last.get(set.id);
            const questions = set.exercises.reduce((sum, ex) => sum + (getKind(ex.type)?.questionCount?.(ex) ?? 1), 0);
            return (
              <li key={set.id}>
                <a className="card set-card" href={href({ page: "set", setId: set.id })}>
                  <span className="set-head">
                    <span className="set-title">{set.title}</span>
                    {stat ? (
                      <span className={`set-score ${accuracy(stat) >= 0.8 ? "set-score-good" : ""}`} title="Last score">
                        {stat.correct}/{stat.answers}
                      </span>
                    ) : (
                      <span className="set-new">New</span>
                    )}
                  </span>
                  {set.description && <span className="muted">{set.description}</span>}
                  <span className="set-meta">
                    <span>{questions === 1 ? "1 question" : `${questions} questions`}</span>
                    {kinds.map((label) => (
                      <span key={label} className="badge">
                        {label}
                      </span>
                    ))}
                    {set.tags.map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
