import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Anthropic from "@anthropic-ai/sdk";
import { formatTime } from "@/lib/utils";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await prisma.profile.findUnique({ where: { userId: session.user.id } });
  if (!profile) return NextResponse.json({ error: "Complete your profile first" }, { status: 400 });

  const body = await req.json();
  const weeks = body.weeks ?? 8;

  const pr5k = profile.pr5kSeconds ? formatTime(profile.pr5kSeconds) : "unknown";
  const pr10k = profile.pr10kSeconds ? formatTime(profile.pr10kSeconds) : "unknown";
  const prHalfMara = profile.prHalfMaraSeconds ? formatTime(profile.prHalfMaraSeconds) : "unknown";
  const targetTime = profile.targetHyroxTimeSeconds ? formatTime(profile.targetHyroxTimeSeconds) : "sub 1 hour";
  const prevTime = profile.prevHyroxTimeSeconds ? formatTime(profile.prevHyroxTimeSeconds) : "first race";

  const prompt = `You are an elite Hyrox coach. Generate a ${weeks}-week Hyrox training plan for this athlete:

ATHLETE PROFILE:
- Gender: ${profile.gender ?? "male"}
- Category: ${profile.targetCategory ?? "open"}
- Weight: ${profile.weightKg ?? "unknown"}kg, Height: ${profile.heightCm ?? "unknown"}cm
- Fitness level: ${profile.fitnessLevel ?? "intermediate"}
- 5K PR: ${pr5k}, 10K PR: ${pr10k}, Half Marathon: ${prHalfMara}
- Squat PR: ${profile.squatPrKg ?? "unknown"}kg, Bench: ${profile.benchPrKg ?? "unknown"}kg, Deadlift: ${profile.deadliftPrKg ?? "unknown"}kg
- Previous Hyrox time: ${prevTime}
- TARGET time: ${targetTime}
- Race date: ${profile.targetRaceDate ? new Date(profile.targetRaceDate).toDateString() : "8 weeks from now"}
- Start date: ${new Date().toISOString().split("T")[0]}

HYROX RACE FORMAT (${profile.gender === "female" ? "Women's" : "Men's"} Open):
- 8 x 1km runs interspersed with 8 stations:
  1. SkiErg 1000m
  2. Sled Push 50m (152kg men / 102kg women)
  3. Sled Pull 50m (103kg men / 78kg women)
  4. Burpee Broad Jump 80m
  5. Row 1000m
  6. Farmers Carry 200m (24kg each hand men / 16kg women)
  7. Sandbag Lunges 100m (20kg men / 10kg women)
  8. Wall Balls 100 reps (6kg to 3m target men / 4kg to 3m women)

Generate a structured JSON training plan. The plan must:
1. Start the week after today
2. Progress from base building → build phase → peak → taper
3. Include 1-2 rest/active recovery days per week
4. Mix: long runs, tempo runs, VO2 intervals, strength (legs + upper), Hyrox circuits, full simulations
5. Progressively increase intensity then taper last 1-2 weeks

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{
  "name": "Hyrox Training Plan – ${targetTime} Target",
  "description": "...",
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "workouts": [
    {
      "date": "YYYY-MM-DD",
      "title": "Long Easy Run – Aerobic Base",
      "type": "long_run",
      "description": "Detailed instructions for this session",
      "estimatedMinutes": 70,
      "order": 0,
      "exercises": [
        {
          "name": "Easy Run",
          "distanceM": 10000,
          "durationSec": 3600,
          "notes": "Zone 2 pace, conversational",
          "order": 0
        }
      ]
    }
  ]
}

Workout types must be one of: long_run, tempo_run, intervals, strength_legs, strength_upper, hyrox_circuit, hyrox_simulation, active_recovery, rest

Generate all ${weeks * 7} days. For rest days, still include a workout entry with type "rest" and minimal exercises.`;

  const message = await anthropic.messages.create({
    model: "claude-opus-4-7",
    max_tokens: 8000,
    messages: [{ role: "user", content: prompt }],
  });

  const content = message.content[0];
  if (content.type !== "text") {
    return NextResponse.json({ error: "AI generation failed" }, { status: 500 });
  }

  let planData;
  try {
    planData = JSON.parse(content.text);
  } catch {
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: "Failed to parse plan" }, { status: 500 });
    }
    planData = JSON.parse(jsonMatch[0]);
  }

  const plan = await prisma.trainingPlan.create({
    data: {
      userId: session.user.id,
      name: planData.name,
      description: planData.description,
      startDate: new Date(planData.startDate),
      endDate: new Date(planData.endDate),
      workouts: {
        create: planData.workouts.map((w: { date: string; title: string; type: string; description?: string; estimatedMinutes?: number; order?: number; exercises?: { name: string; sets?: number; reps?: string; weightKg?: number; distanceM?: number; durationSec?: number; notes?: string; order?: number }[] }) => ({
          date: new Date(w.date),
          title: w.title,
          type: w.type,
          description: w.description ?? "",
          estimatedMinutes: w.estimatedMinutes ?? 60,
          order: w.order ?? 0,
          exercises: {
            create: (w.exercises ?? []).map((e: { name: string; sets?: number; reps?: string; weightKg?: number; distanceM?: number; durationSec?: number; notes?: string; order?: number }, idx: number) => ({
              ...e,
              order: e.order ?? idx,
            })),
          },
        })),
      },
    },
    include: {
      workouts: { include: { exercises: { orderBy: { order: "asc" } } }, orderBy: { date: "asc" } },
    },
  });

  return NextResponse.json(plan, { status: 201 });
}
