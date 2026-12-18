import { useEffect, useState } from "react";
import { formatRelativeTime } from "../lib/format.js";

export function RelativeTime({ date }) {
  const [text, setText] = useState(() => formatRelativeTime(date));

  useEffect(() => {
    const tick = () => setText(formatRelativeTime(date));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [date]);

  return <span>{text}</span>;
}
