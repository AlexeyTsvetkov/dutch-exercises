import { href, useRoute, type Route } from "./router";
import { LibraryPage } from "./pages/LibraryPage";
import { ResultsPage } from "./pages/ResultsPage";
import { SetPage } from "./pages/SetPage";
import { TodayPage, TodayPlayPage } from "./pages/TodayPage";

const nav: { label: string; route: Route; active: Route["page"][] }[] = [
  { label: "Vandaag", route: { page: "home" }, active: ["home", "today"] },
  { label: "Oefeningen", route: { page: "library" }, active: ["library", "set"] },
  { label: "Resultaten", route: { page: "results" }, active: ["results"] },
];

export function App() {
  const route = useRoute();
  return (
    <div className="shell">
      <header className="topbar">
        <a className="brand" href={href({ page: "home" })}>
          Oefenen
        </a>
        <nav className="nav">
          {nav.map((item) => (
            <a key={item.label} href={href(item.route)} aria-current={item.active.includes(route.page) ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="content">
        {route.page === "home" && <TodayPage />}
        {route.page === "today" && <TodayPlayPage />}
        {route.page === "library" && <LibraryPage skill={route.skill} />}
        {route.page === "set" && <SetPage setId={route.setId} />}
        {route.page === "results" && <ResultsPage />}
      </main>
    </div>
  );
}
