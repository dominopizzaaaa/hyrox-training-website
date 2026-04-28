import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type SessionLike = { user?: { id?: string } } | null;

function getUserId(session: SessionLike) {
  return session?.user?.id ?? "";
}

export async function GET() {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const logs = await prisma.workoutLog.findMany({
    where: { userId },
    include: { exercises: true },
    orderBy: { date: "desc" },
  });

  return NextResponse.json(logs);
}

export async function POST(req: Request) {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { date, title, type, notes, rpe, durationMin, exercises } = await req.json();

  const log = await prisma.workoutLog.create({
    data: {
      userId,
      date: new Date(date),
      title,
      type,
      notes,
      rpe,
      durationMin,
      exercises: {
        create: exercises ?? [],
      },
    },
    include: { exercises: true },
  });

  return NextResponse.json(log, { status: 201 });
}
