import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { ReportForm } from "@/components/report-form";

export default async function ReportIncidentPage() {
  await requireUser();
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/incidents"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to incidents
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Report New Incident</h1>
      <p className="mt-2 mb-8 text-slate-500">
        Provide details about the issue to alert the engineering team and begin resolution.
      </p>
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <ReportForm />
      </div>
    </div>
  );
}
