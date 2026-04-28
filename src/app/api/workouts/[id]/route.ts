import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type SessionLike = { user?: { id?: string } } | null;
function getUserId(session: SessionLike) {
  return session?.user?.id ?? "";
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const data = await req.json();

  const workout = await prisma.plannedWorkout.update({
    where: { id },
    data,
    include: { exercises: { orderBy: { order: "asc" } } },
  });

  return NextResponse.json(workout);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.plannedWorkout.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
