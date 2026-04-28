import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTime } from "@/lib/utils";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

type WorkoutInput = {
  date: string;
  title: string;
  type: string;
  description?: string;
  estimatedMinutes?: number;
  order?: number;
  exercises?: ExerciseInput[];
};

type ExerciseInput = {
  name: string;
  sets?: number;
  reps?: string | number;
  weightKg?: number;
  distanceM?: number;
  durationSec?: number;
  notes?: string;
  order?: number;
};

function extractJson(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found");
  return text.slice(start, end + 1);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = (session.user as { id?: string }).id ?? "";
  const profile = await prisma.profile.findUnique({ where: { userId } });
  if (!profile) return NextResponse.json({ error: "Complete your profile first" }, { status: 400 });

  const body = await req.json();

  const pr5k = profile.pr5kSeconds ? formatTime(profile.pr5kSeconds) : "unknown";
  const pr10k = profile.pr10kSeconds ? formatTime(profile.pr10kSeconds) : "unknown";
  const prHalfMara = profile.prHalfMaraSeconds ? formatTime(profile.prHalfMaraSeconds) : "unknown";
  const targetTime = profile.targetHyroxTimeSeconds ? formatTime(profile.targetHyroxTimeSeconds) : "sub 1 hour";
  const prevTime = profile.prevHyroxTimeSeconds ? formatTime(profile.prevHyroxTimeSeconds) : "first race";
  const isFemale = profile.gender === "female";

  const startStr: string = body.startDate ?? (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  })();
  const endStr: string = body.raceDate ?? (() => {
    const fallbackWeeks: number = body.weeks ?? 8;
    const d = new Date(startStr);
    d.setDate(d.getDate() + fallbackWeeks * 7 - 1);
    return d.toISOString().split("T")[0];
  })();

  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.max(7, Math.round((new Date(endStr).getTime() - new Date(startStr).getTime()) / msPerDay) + 1);
  const weeks = Math.round(totalDays / 7);

  const prompt = `You are an elite Hyrox coach. Generate a ${weeks}-week Hyrox training plan as JSON.

ATHLETE:
- Gender: ${isFemale ? "female" : "male"}, Category: ${profile.targetCategory ?? "open"}
- Fitness: ${profile.fitnessLevel ?? "intermediate"}
- Weight: ${profile.weightKg ?? "?"}kg, Height: ${profile.heightCm ?? "?"}cm
- 5K: ${pr5k}, 10K: ${pr10k}, Half Marathon: ${prHalfMara}
- Squat: ${profile.squatPrKg ?? "?"}kg, Bench: ${profile.benchPrKg ?? "?"}kg, Deadlift: ${profile.deadliftPrKg ?? "?"}kg
- Previous Hyrox: ${prevTime}, TARGET: ${targetTime}
- Race date: ${endStr}
- Plan: ${startStr} to ${endStr}

HYROX FORMAT (${isFemale ? "Women's" : "Men's"} Open):
8 x 1km runs + 8 stations: SkiErg 1000m, Sled Push 50m (${isFemale ? "102" : "152"}kg), Sled Pull 50m (${isFemale ? "78" : "103"}kg), Burpee Broad Jump 80m, Row 1000m, Farmers Carry 200m (${isFemale ? "16" : "24"}kg), Sandbag Lunges 100m (${isFemale ? "10" : "20"}kg), Wall Balls 100 reps (${isFemale ? "4" : "6"}kg).

PLAN RULES:
- Periodise: weeks 1-${Math.round(weeks * 0.4)} base, weeks ${Math.round(weeks * 0.4) + 1}-${Math.round(weeks * 0.75)} build, weeks ${Math.round(weeks * 0.75) + 1}-${weeks - 1} peak, week ${weeks} taper
- 1-2 rest/recovery days per week
- Mix: long_run, tempo_run, intervals, strength_legs, strength_upper, hyrox_circuit, hyrox_simulation, active_recovery, rest
- Include sets/reps/weights for strength, distances/durations for cardio
- reps must always be a string (e.g. "8", "3x8", "10-12"), never a number

Return ONLY a JSON object, no markdown, no explanation, exactly this shape:
{
  "name": "Hyrox ${weeks}-Week Plan – ${targetTime}",
  "description": "one sentence summary",
  "startDate": "${startStr}",
  "endDate": "${endStr}",
  "workouts": [
    {
      "date": "YYYY-MM-DD",
      "title": "Short descriptive title",
      "type": "long_run",
      "description": "Detailed session instructions",
      "estimatedMinutes": 70,
      "order": 0,
      "exercises": [
        {"name": "Easy Run", "distanceM": 10000, "durationSec": 3600, "notes": "Zone 2", "order": 0}
      ]
    }
  ]
}

Generate exactly ${totalDays} workout objects (one per day from ${startStr} to ${endStr}). Output JSON only.`;

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: object) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      }

      try {
        send({ type: "status", message: "Connecting to Claude AI…" });

        const claudeStream = anthropic.messages.stream({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 16000,
          messages: [{ role: "user", content: prompt }],
        });

        send({ type: "status", message: "Claude is thinking…" });

        let fullText = "";
        let thinkBuffer = "";
        let lastThinkSent = 0;
        let lastSentCount = 0;

        for await (const event of claudeStream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            const token = event.delta.text;
            fullText += token;
            thinkBuffer += token;

            // Throttle thinking updates to every 50ms
            const now = Date.now();
            if (thinkBuffer.length > 0 && now - lastThinkSent > 50) {
              send({ type: "thinking", text: thinkBuffer });
              thinkBuffer = "";
              lastThinkSent = now;
            }

            // Count workout entries accumulated so far
            const count = (fullText.match(/"date"\s*:/g) ?? []).length;
            if (count > lastSentCount) {
              lastSentCount = count;
              send({ type: "progress", message: `Building workouts… (${count} sessions planned)`, count });
            }
          }
        }

        // Flush remaining tokens
        if (thinkBuffer.length > 0) send({ type: "thinking", text: thinkBuffer });

        send({ type: "status", message: "Saving plan to your calendar…" });

        let planData: {
          name: string;
          description: string;
          startDate: string;
          endDate: string;
          workouts: WorkoutInput[];
        };

        try {
          planData = JSON.parse(extractJson(fullText));
        } catch {
          send({ type: "error", message: "Failed to parse plan — please try again." });
          controller.close();
          return;
        }

        if (!Array.isArray(planData.workouts) || planData.workouts.length === 0) {
          send({ type: "error", message: "Model returned empty plan — please try again." });
          controller.close();
          return;
        }

        const BATCH = 7;
        const plan = await prisma.trainingPlan.create({
          data: {
            userId,
            name: planData.name ?? `Hyrox ${weeks}-Week Plan`,
            description: planData.description ?? "",
            startDate: new Date(planData.startDate ?? startStr),
            endDate: new Date(planData.endDate ?? endStr),
          },
        });

        const allWorkouts: object[] = [];

        for (let i = 0; i < planData.workouts.length; i += BATCH) {
          const batch = planData.workouts.slice(i, i + BATCH);
          const created = await Promise.all(
            batch.map((w: WorkoutInput) =>
              prisma.plannedWorkout.create({
                data: {
                  planId: plan.id,
                  date: new Date(w.date),
                  title: w.title,
                  type: w.type,
                  description: w.description ?? "",
                  estimatedMinutes: w.estimatedMinutes ?? 60,
                  order: w.order ?? 0,
                  exercises: {
                    create: (w.exercises ?? []).map((e: ExerciseInput, idx: number) => ({
                      name: e.name,
                      sets: e.sets ?? null,
                      reps: e.reps != null ? String(e.reps) : null,
                      weightKg: e.weightKg ?? null,
                      distanceM: e.distanceM ?? null,
                      durationSec: e.durationSec ?? null,
                      notes: e.notes ?? null,
                      order: e.order ?? idx,
                    })),
                  },
                },
                include: { exercises: { orderBy: { order: "asc" } } },
              })
            )
          );
          allWorkouts.push(...created);
          send({ type: "workouts", workouts: created, saved: allWorkouts.length, total: planData.workouts.length });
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
