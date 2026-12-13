import { href, useRoute } from "./router";
import { HomePage } from "./pages/HomePage";
import { ResultsPage } from "./pages/ResultsPage";
import { SetPage } from "./pages/SetPage";

export function App() {
  const route = useRoute();
  return (
    <div className="shell">
      <header className="topbar">
        <a className="brand" href={href({ page: "home" })}>
          Oefenen
        </a>
        <nav className="nav">
          <a href={href({ page: "home" })} aria-current={route.page !== "results" ? "page" : undefined}>
            Practice
          </a>
          <a href={href({ page: "results" })} aria-current={route.page === "results" ? "page" : undefined}>
            Results
          </a>
        </nav>
      </header>
      <main className="content">
        {route.page === "set" && <SetPage setId={route.setId} />}
        {route.page === "results" && <ResultsPage />}
        {route.page === "home" && <HomePage />}
      </main>
    </div>
  );
}
