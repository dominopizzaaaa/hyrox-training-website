import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTime } from "@/lib/utils";

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "qwen2.5:7b";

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
  reps?: string;
  weightKg?: number;
  distanceM?: number;
  durationSec?: number;
  notes?: string;
  order?: number;
};

async function ollamaGenerate(prompt: string): Promise<string> {
  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      options: {
        temperature: 0.3,   // lower = more deterministic JSON
        num_predict: 12000, // enough tokens for a full plan
      },
    }),
    // Ollama can be slow on first generation — allow up to 5 min
    signal: AbortSignal.timeout(300_000),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama error ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data.response as string;
}

function extractJson(text: string): string {
  // Try to grab the outermost {...} block (handles leading explanation text)
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found in response");
  return text.slice(start, end + 1);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await prisma.profile.findUnique({ where: { userId: session.user.id } });
  if (!profile) return NextResponse.json({ error: "Complete your profile first" }, { status: 400 });

  const body = await req.json();
  const weeks: number = body.weeks ?? 8;

  const pr5k = profile.pr5kSeconds ? formatTime(profile.pr5kSeconds) : "unknown";
  const pr10k = profile.pr10kSeconds ? formatTime(profile.pr10kSeconds) : "unknown";
  const prHalfMara = profile.prHalfMaraSeconds ? formatTime(profile.prHalfMaraSeconds) : "unknown";
  const targetTime = profile.targetHyroxTimeSeconds ? formatTime(profile.targetHyroxTimeSeconds) : "sub 1 hour";
  const prevTime = profile.prevHyroxTimeSeconds ? formatTime(profile.prevHyroxTimeSeconds) : "first race";
  const isFemale = profile.gender === "female";

  const today = new Date().toISOString().split("T")[0];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() + 1);
  const startStr = startDate.toISOString().split("T")[0];
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + weeks * 7 - 1);
  const endStr = endDate.toISOString().split("T")[0];

  const prompt = `You are an elite Hyrox coach. Generate a ${weeks}-week Hyrox training plan as JSON.

ATHLETE:
- Gender: ${isFemale ? "female" : "male"}, Category: ${profile.targetCategory ?? "open"}
- Fitness: ${profile.fitnessLevel ?? "intermediate"}
- Weight: ${profile.weightKg ?? "?"}kg, Height: ${profile.heightCm ?? "?"}cm
- 5K: ${pr5k}, 10K: ${pr10k}, Half Marathon: ${prHalfMara}
- Squat: ${profile.squatPrKg ?? "?"}kg, Bench: ${profile.benchPrKg ?? "?"}kg, Deadlift: ${profile.deadliftPrKg ?? "?"}kg
- Previous Hyrox: ${prevTime}, TARGET: ${targetTime}
- Race date: ${profile.targetRaceDate ? new Date(profile.targetRaceDate).toISOString().split("T")[0] : "~" + endStr}
- Plan: ${startStr} to ${endStr}

HYROX FORMAT (${isFemale ? "Women's" : "Men's"} Open):
8 x 1km runs + 8 stations: SkiErg 1000m, Sled Push 50m (${isFemale ? "102" : "152"}kg), Sled Pull 50m (${isFemale ? "78" : "103"}kg), Burpee Broad Jump 80m, Row 1000m, Farmers Carry 200m (${isFemale ? "16" : "24"}kg), Sandbag Lunges 100m (${isFemale ? "10" : "20"}kg), Wall Balls 100 reps (${isFemale ? "4" : "6"}kg).

PLAN RULES:
- Periodise: weeks 1-${Math.round(weeks*0.4)} base, weeks ${Math.round(weeks*0.4)+1}-${Math.round(weeks*0.75)} build, weeks ${Math.round(weeks*0.75)+1}-${weeks-1} peak, week ${weeks} taper
- 1-2 rest/recovery days per week
- Mix: long_run, tempo_run, intervals, strength_legs, strength_upper, hyrox_circuit, hyrox_simulation, active_recovery, rest
- Include sets/reps/weights for strength, distances/durations for cardio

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

Generate exactly ${weeks * 7} workout objects (one per day from ${startStr} to ${endStr}). Output JSON only.`;

  let rawText: string;
  try {
    rawText = await ollamaGenerate(prompt);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Ollama unreachable";
    return NextResponse.json(
      { error: `Ollama error: ${msg}. Make sure Ollama is running (ollama serve) and ${OLLAMA_MODEL} is pulled.` },
      { status: 502 }
    );
  }

  let planData: { name: string; description: string; startDate: string; endDate: string; workouts: WorkoutInput[] };
  try {
    planData = JSON.parse(extractJson(rawText));
  } catch {
    console.error("Raw Ollama response:", rawText.slice(0, 500));
    return NextResponse.json({ error: "Failed to parse plan JSON from model. Try again." }, { status: 500 });
  }

  // Validate minimally
  if (!Array.isArray(planData.workouts) || planData.workouts.length === 0) {
    return NextResponse.json({ error: "Model returned an empty workout list. Try again." }, { status: 500 });
  }

  const plan = await prisma.trainingPlan.create({
    data: {
      userId: session.user.id,
      name: planData.name ?? `Hyrox ${weeks}-Week Plan`,
      description: planData.description ?? "",
      startDate: new Date(planData.startDate ?? startStr),
      endDate: new Date(planData.endDate ?? endStr),
      workouts: {
        create: planData.workouts.map((w: WorkoutInput) => ({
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
              reps: e.reps ?? null,
              weightKg: e.weightKg ?? null,
              distanceM: e.distanceM ?? null,
              durationSec: e.durationSec ?? null,
              notes: e.notes ?? null,
              order: e.order ?? idx,
            })),
          },
        })),
      },
    },
    include: {
      workouts: {
        include: { exercises: { orderBy: { order: "asc" } } },
        orderBy: { date: "asc" },
      },
    },
  });

  return NextResponse.json(plan, { status: 201 });
}
