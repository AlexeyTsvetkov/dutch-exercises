import { EmptyState } from "../components/EmptyState";

export function HomePage() {
  return (
    <>
      <h1 className="page-title">Practice</h1>
      <EmptyState title="No exercise sets yet">Sets appear here when they are added to the repository.</EmptyState>
    </>
  );
}
