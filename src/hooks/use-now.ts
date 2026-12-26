import { useEffect, useState } from "react";

/** The current time, read after the first draw; null until then. */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
  }, []);
  return now;
}
