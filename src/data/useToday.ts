import { useEffect, useState } from "react";
import { localDate } from "./stats";

/** Today's Date, refreshed if the tab stays open past midnight. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => {
      const now = new Date();
      setToday((prev) => (localDate(prev) === localDate(now) ? prev : now));
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return today;
}
