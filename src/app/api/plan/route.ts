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

  const plans = await prisma.trainingPlan.findMany({
    where: { userId },
    include: {
      workouts: {
        include: { exercises: { orderBy: { order: "asc" } } },
        orderBy: { date: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(plans);
}

export async function POST(req: Request) {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, description, startDate, endDate, workouts } = await req.json();

  const plan = await prisma.trainingPlan.create({
    data: {
      userId,
      name,
      description,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      workouts: {
        create: workouts?.map((w: { date: string; title: string; type: string; description?: string; estimatedMinutes?: number; order?: number; exercises?: { name: string; sets?: number; reps?: string; weightKg?: number; distanceM?: number; durationSec?: number; notes?: string; order?: number }[] }) => ({
          date: new Date(w.date),
          title: w.title,
          type: w.type,
          description: w.description,
          estimatedMinutes: w.estimatedMinutes,
          order: w.order ?? 0,
          exercises: {
            create: w.exercises?.map((e: { name: string; sets?: number; reps?: string; weightKg?: number; distanceM?: number; durationSec?: number; notes?: string; order?: number }, idx: number) => ({
              ...e,
              order: e.order ?? idx,
            })) ?? [],
          },
        })) ?? [],
      },
    },
    include: {
      workouts: { include: { exercises: true } },
    },
  });

  return NextResponse.json(plan, { status: 201 });
}
