import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generatePlan } from "@/lib/planGenerator";

type SessionLike = { user?: { id?: string } } | null;
function getUserId(session: SessionLike) {
  return session?.user?.id ?? "";
}

export async function POST(req: Request) {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await prisma.profile.findUnique({ where: { userId } });
  if (!profile) return NextResponse.json({ error: "Complete your profile first" }, { status: 400 });

  const body = await req.json();

  const startStr: string = body.startDate ?? (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  })();
  const endStr: string = body.raceDate ?? (() => {
    const weeks: number = body.weeks ?? 8;
    const d = new Date(startStr);
    d.setDate(d.getDate() + weeks * 7 - 1);
    return d.toISOString().split("T")[0];
  })();

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: object) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      }

      try {
        send({ type: "status", message: "Building your personalised plan…" });

        // Generate the plan synchronously — instant, no LLM needed
        const planData = generatePlan(profile, startStr, endStr);

        if (!planData.workouts.length) {
          send({ type: "error", message: "Failed to generate plan — check your dates." });
          controller.close();
          return;
        }

        send({ type: "status", message: `Generated ${planData.workouts.length} sessions — saving to calendar…` });

        // Save plan header
        const plan = await prisma.trainingPlan.create({
          data: {
            userId,
            name: planData.name,
            description: planData.description,
            startDate: new Date(planData.startDate),
            endDate: new Date(planData.endDate),
          },
        });

        // Save workouts in weekly batches, streaming each so the calendar fills live
        const BATCH = 7;
        const allWorkouts: object[] = [];

        for (let i = 0; i < planData.workouts.length; i += BATCH) {
          const batch = planData.workouts.slice(i, i + BATCH);

          const created = await Promise.all(
            batch.map((w) =>
              prisma.plannedWorkout.create({
                data: {
                  planId: plan.id,
                  date: new Date(w.date + "T12:00:00Z"),
                  title: w.title,
                  type: w.type,
                  description: w.description,
                  estimatedMinutes: w.estimatedMinutes,
                  order: w.order,
                  exercises: {
                    create: w.exercises.map((e) => ({
                      name: e.name,
                      sets: e.sets ?? null,
                      reps: e.reps != null ? String(e.reps) : null,
                      weightKg: e.weightKg ?? null,
                      distanceM: e.distanceM ?? null,
                      durationSec: e.durationSec ?? null,
                      notes: e.notes ?? null,
                      order: e.order,
                    })),
                  },
                },
                include: { exercises: { orderBy: { order: "asc" } } },
              })
            )
          );

          allWorkouts.push(...created);

          send({
            type: "workouts",
            workouts: created,
            saved: allWorkouts.length,
            total: planData.workouts.length,
          });
        }

        send({ type: "done", plan: { ...plan, workouts: allWorkouts } });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        send({ type: "error", message: msg });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
