import { useEffect, useState } from "react";

// Hash routes work on GitHub Pages without server rewrites.
export type Route =
  | { page: "home" }
  | { page: "library" }
  | { page: "today" }
  | { page: "set"; setId: string }
  | { page: "results" };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "set" && parts[1]) return { page: "set", setId: decodeURIComponent(parts[1]) };
  if (parts[0] === "sets") return { page: "library" };
  if (parts[0] === "today") return { page: "today" };
  if (parts[0] === "results") return { page: "results" };
  return { page: "home" };
}

export function href(route: Route): string {
  switch (route.page) {
    case "home":
      return "#/";
    case "library":
      return "#/sets";
    case "today":
      return "#/today";
    case "set":
      return `#/set/${encodeURIComponent(route.setId)}`;
    case "results":
      return "#/results";
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
