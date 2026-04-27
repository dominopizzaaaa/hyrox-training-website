import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const logs = await prisma.workoutLog.findMany({
    where: { userId: session.user.id },
    include: { exercises: true },
    orderBy: { date: "desc" },
  });

  return NextResponse.json(logs);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { date, title, type, notes, rpe, durationMin, exercises } = await req.json();

  const log = await prisma.workoutLog.create({
    data: {
      userId: session.user.id,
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
