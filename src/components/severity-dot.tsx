import { severityLabel } from "@/lib/format";

const colors: Record<string, string> = {
  CRITICAL: "bg-rose-500 shadow-sm shadow-rose-200",
  HIGH: "bg-orange-500",
  MEDIUM: "bg-yellow-400",
  LOW: "bg-emerald-500",
};

export function SeverityDot({ severity }: { severity: string }) {
  return (
    <div className="flex items-center">
      <span className={`mr-2 inline-block h-2 w-2 rounded-full ${colors[severity] ?? "bg-slate-400"}`} />
      <span className="text-xs font-medium text-slate-700">{severityLabel(severity)}</span>
    </div>
  );
}
