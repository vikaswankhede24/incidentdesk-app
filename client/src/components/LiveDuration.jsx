import { useEffect, useState } from "react";
import { formatDuration } from "../lib/format.js";

export function LiveDuration({ startedAt, endedAt }) {
  const start = new Date(startedAt).getTime();
  const [now, setNow] = useState(() => Date.now());
  const ms = (endedAt ? new Date(endedAt).getTime() : now) - start;

  useEffect(() => {
    if (endedAt) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [endedAt]);

  return <span>{formatDuration(ms)}</span>;
}
