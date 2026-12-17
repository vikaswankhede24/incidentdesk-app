import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? "RESOLVED,CLOSED";
  const where =
    status === "ALL"
      ? {}
      : status.includes(",")
        ? { status: { in: status.split(",") } }
        : { status };

  const incidents = await prisma.incident.findMany({
    where,
    include: { owner: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  const header = [
    "Number",
    "Title",
    "Status",
    "Severity",
    "Service",
    "Owner",
    "Created At",
    "Resolved At",
    "Duration Minutes",
  ];
  const rows = incidents.map((incident) => {
    const duration =
      incident.resolvedAt
        ? Math.round((incident.resolvedAt.getTime() - incident.createdAt.getTime()) / 60000)
        : "";
    return [
      incident.number,
      incident.title,
      incident.status,
      incident.severity,
      incident.service,
      incident.owner?.name ?? "",
      incident.createdAt.toISOString(),
      incident.resolvedAt?.toISOString() ?? "",
      String(duration),
    ].map(csvCell);
  });

  const csv = [header.join(","), ...rows.map((row) => row.join(","))].join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="incidentdesk-export.csv"`,
    },
  });
}
