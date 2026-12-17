import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = (await request.json()) as {
    type?: string;
    value?: string;
    label?: string;
    verified?: boolean;
    primary?: boolean;
  };
  const channel = await prisma.alertChannel.update({
    where: { id },
    data: {
      ...(body.type ? { type: body.type.toUpperCase() } : {}),
      ...(body.value !== undefined ? { value: body.value.trim() } : {}),
      ...(body.label !== undefined ? { label: body.label.trim() } : {}),
      ...(body.verified !== undefined ? { verified: body.verified } : {}),
      ...(body.primary !== undefined ? { primary: body.primary } : {}),
    },
  });
  return NextResponse.json({ channel });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.alertChannel.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
