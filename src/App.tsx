import { useEffect } from "react";
import { MuteButton } from "./components/MuteButton";
import { findSet } from "./data/library";
import { skillLabels } from "./data/skills";
import { href, useRoute, type Route } from "./router";
import { LibraryPage } from "./pages/LibraryPage";
import { ResultsPage } from "./pages/ResultsPage";
import { SetPage } from "./pages/SetPage";
import { TodayPage, TodayPlayPage } from "./pages/TodayPage";

const APP_NAME = "ZenDutch";

const nav: { label: string; route: Route; active: Route["page"][] }[] = [
  { label: "Today", route: { page: "home" }, active: ["home", "today"] },
  { label: "Exercises", route: { page: "library" }, active: ["library", "set"] },
  { label: "Results", route: { page: "results" }, active: ["results"] },
];

function pageTitle(route: Route): string {
  switch (route.page) {
    case "home":
    case "today":
      return `Today — ${APP_NAME}`;
    case "library":
      return `${route.skill ? skillLabels[route.skill] : "Exercises"} — ${APP_NAME}`;
    case "set": {
      const set = findSet(route.setId);
      return set ? `${set.title} — ${APP_NAME}` : APP_NAME;
    }
    case "results":
      return `Results — ${APP_NAME}`;
  }
}

export function App() {
  const route = useRoute();
  useEffect(() => {
    document.title = pageTitle(route);
  }, [route]);
  return (
    <div className="shell">
      <header className="topbar">
        <a className="brand" href={href({ page: "home" })}>
          {APP_NAME}
        </a>
        <nav className="nav">
          {nav.map((item) => (
            <a key={item.label} href={href(item.route)} aria-current={item.active.includes(route.page) ? "page" : undefined}>
              {item.label}
            </a>
          ))}
          <MuteButton />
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
