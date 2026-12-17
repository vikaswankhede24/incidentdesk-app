const DISPLAY_TZ = "America/New_York";

export function formatRelativeTime(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function formatDuration(ms: number) {
  if (ms <= 0) return "0m";
  const totalMins = Math.round(ms / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatDateTime(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: DISPLAY_TZ,
  });
}

export function formatShortDateTime(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: DISPLAY_TZ,
  });
}

export function signedDurationHint(deltaMs: number) {
  const abs = formatDuration(Math.abs(deltaMs));
  if (deltaMs === 0) return "Same as prior period";
  return `${deltaMs > 0 ? "+" : "−"}${abs} vs prior period`;
}

export function initialsFromName(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function statusLabel(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function activityHeading(type: string) {
  if (type === "CREATED") return "Incident Created";
  if (type === "ASSIGNMENT") return "Assignment Changed";
  if (type === "COMMENT") return "Update";
  if (type.startsWith("STATUS")) {
    const status = type.split(":")[1];
    return status ? `Status changed to ${statusLabel(status)}` : "Status changed";
  }
  return "Update";
}

export function severityLabel(severity: string) {
  return severity.charAt(0) + severity.slice(1).toLowerCase();
}
