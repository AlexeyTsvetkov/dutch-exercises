import { EmptyState } from "../components/EmptyState";
import { Player } from "../components/Player";
import { findSet } from "../data/library";
import { attemptStore } from "../data/store";
import { href } from "../router";

export function SetPage({ setId }: { setId: string }) {
  const set = findSet(setId);
  if (!set) {
    return (
      <EmptyState title="Deze oefening bestaat niet">
        <a href={href({ page: "library" })}>Alle oefeningen</a>
      </EmptyState>
    );
  }
  return (
    <>
      <h1 className="page-title">{set.title}</h1>
      <Player key={set.id} set={set} onFinish={attemptStore.add} />
    </>
  );
}
