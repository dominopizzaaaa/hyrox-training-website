import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type SessionLike = { user?: { id?: string } } | null;
function getUserId(session: SessionLike) {
  return session?.user?.id ?? "";
}

export async function POST(req: Request) {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { planId, date, title, type, description, estimatedMinutes } = await req.json();

  // Find the user's active plan if planId not provided
  let resolvedPlanId = planId;
  if (!resolvedPlanId) {
    const plan = await prisma.trainingPlan.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    if (!plan) return NextResponse.json({ error: "No training plan found" }, { status: 400 });
    resolvedPlanId = plan.id;
  }

  const workout = await prisma.plannedWorkout.create({
    data: {
      planId: resolvedPlanId,
      date: new Date(date),
      title: title ?? "New Workout",
      type: type ?? "hyrox_circuit",
      description: description ?? "",
      estimatedMinutes: estimatedMinutes ?? 60,
      order: 0,
    },
    include: { exercises: true },
  });

  return NextResponse.json(workout, { status: 201 });
}
