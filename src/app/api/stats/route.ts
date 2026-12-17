import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { dashboardStats, historyStats } from "@/lib/incidents";

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const kind = new URL(request.url).searchParams.get("kind");
  if (kind === "history") {
    return NextResponse.json(await historyStats());
  }
  return NextResponse.json(await dashboardStats());
}
