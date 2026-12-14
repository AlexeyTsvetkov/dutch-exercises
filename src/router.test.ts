import { describe, expect, it } from "vitest";
import { href, parseRoute } from "./router";

describe("router", () => {
  it("parses routes", () => {
    expect(parseRoute("")).toEqual({ page: "home" });
    expect(parseRoute("#/results")).toEqual({ page: "results" });
    expect(parseRoute("#/set/reading-01")).toEqual({ page: "set", setId: "reading-01" });
    expect(parseRoute("#/nonsense")).toEqual({ page: "home" });
    expect(parseRoute("#/sets")).toEqual({ page: "library" });
    expect(parseRoute("#/today")).toEqual({ page: "today" });
    expect(parseRoute("#/sets?skill=listening")).toEqual({ page: "library", skill: "listening" });
    expect(parseRoute("#/sets?skill=nonsense")).toEqual({ page: "library" });
  });

  it("round-trips set ids", () => {
    const route = { page: "set", setId: "de/het 1" } as const;
    expect(parseRoute(href(route))).toEqual(route);
  });

  it("round-trips the skill filter", () => {
    const route = { page: "library", skill: "grammar" } as const;
    expect(parseRoute(href(route))).toEqual(route);
  });
});
