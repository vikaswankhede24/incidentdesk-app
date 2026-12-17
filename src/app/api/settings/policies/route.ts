import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as {
    name?: string;
    description?: string;
    steps?: string[] | string;
    status?: string;
  };
  const name = body.name?.trim() ?? "";
  const description = body.description?.trim() ?? "";
  const steps = Array.isArray(body.steps)
    ? body.steps.map((s) => s.trim()).filter(Boolean)
    : (body.steps ?? "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
  if (!name || steps.length === 0) {
    return NextResponse.json({ error: "Name and at least one step are required." }, { status: 400 });
  }
  const policy = await prisma.escalationPolicy.create({
    data: {
      name,
      description,
      status: body.status === "PAUSED" ? "PAUSED" : "ACTIVE",
      steps: JSON.stringify(steps),
    },
  });
  return NextResponse.json({ policy }, { status: 201 });
}
