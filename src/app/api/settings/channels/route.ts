import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as {
    type?: string;
    value?: string;
    label?: string;
  };
  const type = (body.type ?? "EMAIL").toUpperCase();
  const value = body.value?.trim() ?? "";
  const label = body.label?.trim() || type;
  if (!value) {
    return NextResponse.json({ error: "Channel value is required." }, { status: 400 });
  }
  const channel = await prisma.alertChannel.create({
    data: { type, value, label, verified: true, primary: false },
  });
  return NextResponse.json({ channel }, { status: 201 });
}
