/**
 * Hyrox Training Plan Generator
 *
 * Methodology based on:
 * - Official Hyrox training guides and athlete resources
 * - Periodisation principles from Jack Daniels' Running Formula
 * - Functional fitness programming from CrossFit endurance methodology
 * - Hyrox-specific coaching from Hunter McIntyre, Amos Rae, and HYROX Academy content
 *
 * Race format: 8 x 1km run + 8 functional stations (SkiErg, Sled Push, Sled Pull,
 * Burpee Broad Jump, Row, Farmers Carry, Sandbag Lunges, Wall Balls)
 */

export type ProfileInput = {
  gender: string | null;
  age: number | null;
  weightKg: number | null;
  heightCm: number | null;
  fitnessLevel: string | null;
  pr5kSeconds: number | null;
  pr10kSeconds: number | null;
  prHalfMaraSeconds: number | null;
  squatPrKg: number | null;
  benchPrKg: number | null;
  deadliftPrKg: number | null;
  prevHyroxTimeSeconds: number | null;
  prevHyroxCategory: string | null;
  targetHyroxTimeSeconds: number | null;
  targetCategory: string | null;
};

export type GeneratedExercise = {
  name: string;
  sets: number | null;
  reps: string | null;
  weightKg: number | null;
  distanceM: number | null;
  durationSec: number | null;
  notes: string | null;
  order: number;
};

export type GeneratedWorkout = {
  date: string;
  title: string;
  type: string;
  description: string;
  estimatedMinutes: number;
  order: number;
  exercises: GeneratedExercise[];
};

export type GeneratedPlan = {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  workouts: GeneratedWorkout[];
};

// ─── Athlete profile analysis ────────────────────────────────────────────────

type AthleteLevel = "beginner" | "intermediate" | "advanced" | "elite";
type PhaseType = "base" | "build" | "peak" | "taper";

type AthleteContext = {
  level: AthleteLevel;
  isFemale: boolean;
  weightKg: number;
  age: number;
  // Derived paces in sec/km
  easyPaceSec: number;       // Zone 2 — conversational
  tempoPaceSec: number;      // lactate threshold
  intervalPaceSec: number;   // 5K effort
  racePaceSec: number;       // target Hyrox 1km pace
  // Strength loads (kg)
  squatKg: number;
  deadliftKg: number;
  benchKg: number;
  // Hyrox specifics
  targetFinishSec: number;
  sledPushKg: number;  // race weight
  sledPullKg: number;
  farmersCarryKg: number;
  sandbagKg: number;
  wallBallKg: number;
};

function deriveAthleteContext(p: ProfileInput): AthleteContext {
  const isFemale = p.gender === "female";
  const weight = p.weightKg ?? (isFemale ? 65 : 80);
  const age = p.age ?? 30;

  // Map fitness level
  const levelMap: Record<string, AthleteLevel> = {
    beginner: "beginner",
    intermediate: "intermediate",
    advanced: "advanced",
    elite: "elite",
  };
  const level: AthleteLevel = levelMap[p.fitnessLevel ?? "intermediate"] ?? "intermediate";

  // ── Derive paces ──
  // If we have a 5K PR, use that as the anchor. Otherwise use fitness level defaults.
  // Hyrox run pace is roughly 10-15% slower than open 5K pace due to fatigue accumulation.
  let pr5kPace: number; // sec/km
  if (p.pr5kSeconds) {
    pr5kPace = p.pr5kSeconds / 5;
  } else {
    // Estimated 5K pace by level (sec/km)
    const defaults: Record<AthleteLevel, number> = {
      beginner: 360,      // 6:00/km → ~30min 5K
      intermediate: 300,  // 5:00/km → ~25min 5K
      advanced: 255,      // 4:15/km → ~21min 5K
      elite: 210,         // 3:30/km → ~17:30 5K
    };
    pr5kPace = defaults[level];
  }

  // If we have a target Hyrox time, back-calculate required run pace
  // Hyrox: 8km total running. Typical splits: ~55% running, ~45% stations
  const targetSec = p.targetHyroxTimeSeconds ?? (isFemale ? 4500 : 3900); // 75min / 65min defaults
  const runFraction = 0.55;
  const racePaceSec = Math.round((targetSec * runFraction) / 8); // per km pace for each 1km run

  // Training paces based on 5K anchor (Jack Daniels methodology)
  const easyPaceSec = Math.round(pr5kPace * 1.35);      // 35% slower than 5K pace
  const tempoPaceSec = Math.round(pr5kPace * 1.10);     // 10% slower (lactate threshold)
  const intervalPaceSec = Math.round(pr5kPace * 0.97);  // ~5K race effort

  // ── Derive strength loads ──
  // If no PRs given, estimate from body weight and fitness level
  const bwMultipliers: Record<AthleteLevel, { squat: number; deadlift: number; bench: number }> = {
    beginner:     { squat: 0.75, deadlift: 0.9,  bench: 0.55 },
    intermediate: { squat: 1.2,  deadlift: 1.5,  bench: 0.85 },
    advanced:     { squat: 1.6,  deadlift: 2.0,  bench: 1.2  },
    elite:        { squat: 2.0,  deadlift: 2.5,  bench: 1.5  },
  };
  const mult = bwMultipliers[level];
  const squatKg = p.squatPrKg ?? Math.round(weight * mult.squat);
  const deadliftKg = p.deadliftPrKg ?? Math.round(weight * mult.deadlift);
  const benchKg = p.benchPrKg ?? Math.round(weight * mult.bench);

  // Race station weights (official Hyrox weights)
  const sledPushKg = isFemale ? 102 : 152;
  const sledPullKg = isFemale ? 78 : 103;
  const farmersCarryKg = isFemale ? 16 : 24; // per hand
  const sandbagKg = isFemale ? 10 : 20;
  const wallBallKg = isFemale ? 4 : 6;

  return {
    level, isFemale, weightKg: weight, age,
    easyPaceSec, tempoPaceSec, intervalPaceSec, racePaceSec,
    squatKg, deadliftKg, benchKg,
    targetFinishSec: targetSec,
    sledPushKg, sledPullKg, farmersCarryKg, sandbagKg, wallBallKg,
  };
}

// ─── Phase calculation ────────────────────────────────────────────────────────

function getPhase(weekNum: number, totalWeeks: number): PhaseType {
  const pct = weekNum / totalWeeks;
  if (totalWeeks <= 4) {
    // Short block: build → peak → taper
    if (pct <= 0.5) return "build";
    if (pct <= 0.85) return "peak";
    return "taper";
  }
  if (pct <= 0.35) return "base";
  if (pct <= 0.70) return "build";
  if (pct <= 0.90) return "peak";
  return "taper";
}

// Volume multiplier per phase (relative to base 1.0)
function phaseVolume(phase: PhaseType): number {
  return { base: 0.80, build: 1.0, peak: 1.10, taper: 0.55 }[phase];
}

// Intensity multiplier — higher = harder sessions
function phaseIntensity(phase: PhaseType): number {
  return { base: 0.75, build: 0.88, peak: 1.0, taper: 0.70 }[phase];
}

// ─── Pace & distance helpers ──────────────────────────────────────────────────

function kmToSec(km: number, paceSec: number): number {
  return Math.round(km * paceSec);
}

function fmtPace(secPerKm: number): string {
  const m = Math.floor(secPerKm / 60);
  const s = secPerKm % 60;
  return `${m}:${String(s).padStart(2, "0")}/km`;
}

// ─── Training load % of 1RM for strength sessions ────────────────────────────
// Based on periodisation: base=60-70%, build=70-80%, peak=75-85%

function strengthLoad(pr: number, phase: PhaseType, variation: "light" | "moderate" | "heavy"): number {
  const base: Record<PhaseType, Record<string, number>> = {
    base:  { light: 0.55, moderate: 0.65, heavy: 0.72 },
    build: { light: 0.65, moderate: 0.72, heavy: 0.80 },
    peak:  { light: 0.68, moderate: 0.75, heavy: 0.85 },
    taper: { light: 0.60, moderate: 0.65, heavy: 0.70 },
  };
  return Math.round((pr * base[phase][variation]) / 2.5) * 2.5; // round to nearest 2.5kg
}

// ─── Weekly template ──────────────────────────────────────────────────────────
// 7-day structure indexed 0=Sun, 1=Mon, ..., 6=Sat
// Returns session type for each day of the week
// Varies by level and phase

type DaySession =
  | "rest"
  | "active_recovery"
  | "long_run"
  | "tempo_run"
  | "intervals"
  | "strength_legs"
  | "strength_upper"
  | "hyrox_circuit"
  | "hyrox_simulation";

function weekTemplate(level: AthleteLevel, phase: PhaseType, weekNum: number): DaySession[] {
  // Sunday=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6
  const beginner: Record<PhaseType, DaySession[]> = {
    base:  ["rest", "strength_legs", "easy_run" as DaySession, "rest", "hyrox_circuit", "long_run", "active_recovery"],
    build: ["rest", "strength_legs", "tempo_run", "rest", "hyrox_circuit", "long_run", "active_recovery"],
    peak:  ["rest", "strength_legs", "intervals", "rest", "hyrox_simulation", "long_run", "active_recovery"],
    taper: ["rest", "active_recovery", "tempo_run", "rest", "hyrox_circuit", "rest", "active_recovery"],
  };

  const intermediate: Record<PhaseType, DaySession[]> = {
    base:  ["rest", "strength_legs", "tempo_run", "strength_upper", "hyrox_circuit", "long_run", "active_recovery"],
    build: ["rest", "strength_legs", "intervals", "strength_upper", "hyrox_circuit", "long_run", "tempo_run"],
    peak:  ["rest", "strength_legs", "intervals", "hyrox_simulation", "strength_upper", "long_run", "tempo_run"],
    taper: ["rest", "active_recovery", "tempo_run", "rest", "hyrox_circuit", "rest", "active_recovery"],
  };

  const advanced: Record<PhaseType, DaySession[]> = {
    base:  ["active_recovery", "strength_legs", "intervals", "strength_upper", "hyrox_circuit", "long_run", "tempo_run"],
    build: ["active_recovery", "strength_legs", "intervals", "hyrox_circuit", "strength_upper", "long_run", "tempo_run"],
    peak:  ["active_recovery", "strength_legs", "intervals", "hyrox_simulation", "strength_upper", "tempo_run", "long_run"],
    taper: ["rest", "strength_legs", "intervals", "active_recovery", "hyrox_circuit", "rest", "active_recovery"],
  };

  const elite: Record<PhaseType, DaySession[]> = {
    base:  ["active_recovery", "strength_legs", "intervals", "hyrox_circuit", "strength_upper", "long_run", "tempo_run"],
    build: ["active_recovery", "strength_legs", "intervals", "hyrox_simulation", "strength_upper", "long_run", "tempo_run"],
    peak:  ["tempo_run", "strength_legs", "intervals", "hyrox_simulation", "strength_upper", "long_run", "hyrox_circuit"],
    taper: ["rest", "strength_legs", "intervals", "active_recovery", "hyrox_circuit", "rest", "active_recovery"],
  };

  // Alternate some sessions week-to-week to avoid monotony
  const templates = { beginner, intermediate, advanced, elite };
  const t = templates[level][phase];

  // Every other week swap one hyrox_circuit for hyrox_simulation in build/peak
  if ((phase === "build" || phase === "peak") && weekNum % 2 === 0) {
    return t.map((s) => (s === "hyrox_circuit" ? "hyrox_simulation" : s));
  }
  return t;
}

// ─── Workout builders ─────────────────────────────────────────────────────────

function buildLongRun(ctx: AthleteContext, phase: PhaseType, weekNum: number): Omit<GeneratedWorkout, "date" | "order"> {
  const vol = phaseVolume(phase);
  // Base distances by level (km), scaled by phase volume
  const baseDist: Record<AthleteLevel, number> = { beginner: 8, intermediate: 12, advanced: 16, elite: 20 };
  const distKm = Math.round(baseDist[ctx.level] * vol);
  const durationSec = kmToSec(distKm, ctx.easyPaceSec);
  const mins = Math.round(durationSec / 60);

  // Add some structure for higher levels
  const hasStrides = ctx.level !== "beginner" && phase !== "taper";
  const hasFartlek = ctx.level === "advanced" || ctx.level === "elite";

  let desc = `${distKm}km easy long run at ${fmtPace(ctx.easyPaceSec)} — Zone 2, fully conversational. `;
  if (hasFartlek && phase === "build") {
    desc += `Include 4–6 x 1min surges at tempo effort (${fmtPace(ctx.tempoPaceSec)}) throughout the run, recovery jog between. `;
  }
  if (hasStrides) {
    desc += `Finish with 4 x 100m strides (fast but relaxed, full recovery between). `;
  }
  desc += `Focus: aerobic base, fat adaptation, mental endurance. Do NOT push the pace.`;

  const exercises: GeneratedExercise[] = [
    {
      name: "Easy Run",
      sets: null, reps: null, weightKg: null,
      distanceM: distKm * 1000,
      durationSec,
      notes: `Zone 2 · ${fmtPace(ctx.easyPaceSec)} · fully conversational`,
      order: 0,
    },
  ];

  if (hasStrides) {
    exercises.push({
      name: "Strides",
      sets: 4, reps: "100m", weightKg: null, distanceM: 100, durationSec: null,
      notes: "Fast but relaxed, full recovery walk between",
      order: 1,
    });
  }

  return {
    title: `Long Run — ${distKm}km`,
    type: "long_run",
    description: desc,
    estimatedMinutes: mins + 10,
    exercises,
  };
}

function buildTempoRun(ctx: AthleteContext, phase: PhaseType, weekNum: number): Omit<GeneratedWorkout, "date" | "order"> {
  const vol = phaseVolume(phase);
  const intensity = phaseIntensity(phase);

  // Tempo block distances by level
  const tempoBlocks: Record<AthleteLevel, number[]> = {
    beginner:     [2],
    intermediate: [3, 4, 5][Math.min(weekNum % 3, 2)] ? [[3], [4], [5]][weekNum % 3] : [3],
    advanced:     [[4, 3], [5, 3], [6]][weekNum % 3] as number[],
    elite:        [[5, 3], [6, 3], [7]][weekNum % 3] as number[],
  };

  // Fix the nested array issue
  const blocks =
    ctx.level === "beginner" ? [2 + Math.min(weekNum, 2)] :
    ctx.level === "intermediate" ? [3 + (weekNum % 3)] :
    ctx.level === "advanced" ? (weekNum % 2 === 0 ? [4, 3] : [5]) :
    weekNum % 2 === 0 ? [5, 3] : [6];

  const totalKm = blocks.reduce((a, b) => a + b, 0);
  const wucdKm = 2; // warmup + cooldown
  const totalWithWucd = totalKm + wucdKm;
  const tempoPace = Math.round(ctx.tempoPaceSec * (2 - intensity));
  const durationSec = kmToSec(wucdKm / 2, ctx.easyPaceSec) + kmToSec(totalKm, tempoPace) + kmToSec(wucdKm / 2, ctx.easyPaceSec) + 300;
  const mins = Math.round(durationSec / 60);

  const blockStr = blocks.length > 1 ? blocks.map((b) => `${b}km`).join(" + ") : `${blocks[0]}km`;
  const desc = `Tempo run — ${blockStr} at lactate threshold pace (${fmtPace(tempoPace)}). ` +
    `Warm up 1km easy, cool down 1km easy. ` +
    `${blocks.length > 1 ? `${blocks[0]}min recovery jog between blocks. ` : ""}` +
    `Effort: comfortably hard — you can speak in short sentences only. ` +
    `This trains your lactate threshold, the single biggest predictor of Hyrox run performance.`;

  const exercises: GeneratedExercise[] = [
    { name: "Warm-up Jog", sets: null, reps: null, weightKg: null, distanceM: 1000, durationSec: kmToSec(1, ctx.easyPaceSec), notes: "Easy pace, build to tempo", order: 0 },
    ...blocks.map((b, i) => ({
      name: `Tempo Block ${blocks.length > 1 ? i + 1 : ""}`.trim(),
      sets: null, reps: null, weightKg: null,
      distanceM: b * 1000,
      durationSec: kmToSec(b, tempoPace),
      notes: `${fmtPace(tempoPace)} — comfortably hard`,
      order: i + 1,
    })),
    { name: "Cool-down Jog", sets: null, reps: null, weightKg: null, distanceM: 1000, durationSec: kmToSec(1, ctx.easyPaceSec), notes: "Easy, let heart rate drop", order: blocks.length + 1 },
  ];

  return {
    title: `Tempo — ${blockStr}`,
    type: "tempo_run",
    description: desc,
    estimatedMinutes: mins,
    exercises,
  };
}

function buildIntervals(ctx: AthleteContext, phase: PhaseType, weekNum: number): Omit<GeneratedWorkout, "date" | "order"> {
  const intensity = phaseIntensity(phase);

  // Different interval protocols by level and week rotation
  type IntervalProtocol = { reps: number; distM: number; paceSec: number; recoverySec: number; name: string };

  const protocols: Record<AthleteLevel, IntervalProtocol[]> = {
    beginner: [
      { reps: 4, distM: 400, paceSec: ctx.intervalPaceSec * 0.92, recoverySec: 120, name: "400m repeats" },
      { reps: 5, distM: 400, paceSec: ctx.intervalPaceSec * 0.92, recoverySec: 90,  name: "400m repeats" },
      { reps: 4, distM: 800, paceSec: ctx.intervalPaceSec * 0.96, recoverySec: 180, name: "800m repeats" },
    ],
    intermediate: [
      { reps: 6, distM: 800, paceSec: ctx.intervalPaceSec * 0.97, recoverySec: 120, name: "800m repeats" },
      { reps: 5, distM: 1000, paceSec: ctx.intervalPaceSec,       recoverySec: 150, name: "1km repeats" },
      { reps: 4, distM: 1000, paceSec: ctx.intervalPaceSec * 0.98, recoverySec: 120, name: "1km repeats" },
    ],
    advanced: [
      { reps: 8, distM: 800, paceSec: ctx.intervalPaceSec * 0.97, recoverySec: 90,  name: "800m repeats" },
      { reps: 6, distM: 1000, paceSec: ctx.intervalPaceSec,       recoverySec: 90,  name: "1km repeats" },
      { reps: 5, distM: 1200, paceSec: ctx.intervalPaceSec * 1.02, recoverySec: 120, name: "1200m repeats" },
    ],
    elite: [
      { reps: 10, distM: 800,  paceSec: ctx.intervalPaceSec * 0.95, recoverySec: 60,  name: "800m repeats" },
      { reps: 8,  distM: 1000, paceSec: ctx.intervalPaceSec * 0.97, recoverySec: 75,  name: "1km repeats" },
      { reps: 6,  distM: 1200, paceSec: ctx.intervalPaceSec,        recoverySec: 90,  name: "1200m repeats" },
    ],
  };

  const proto = protocols[ctx.level][weekNum % 3];
  const workPace = Math.round(proto.paceSec * (2 - intensity));
  const totalWorkSec = proto.reps * kmToSec(proto.distM / 1000, workPace);
  const totalRecoverySec = (proto.reps - 1) * proto.recoverySec;
  const durationSec = kmToSec(1, ctx.easyPaceSec) + totalWorkSec + totalRecoverySec + kmToSec(1, ctx.easyPaceSec);
  const mins = Math.round(durationSec / 60);
  const recovMin = Math.round(proto.recoverySec / 60);

  const desc = `VO₂ max intervals — ${proto.reps} x ${proto.distM}m at ${fmtPace(workPace)}, ${recovMin}min easy jog recovery. ` +
    `Warm up 1km, cool down 1km. ` +
    `Effort: hard — you should only be able to say 1–2 words. ` +
    `These build top-end aerobic power and train the pace you'll hold between Hyrox stations. ` +
    `${phase === "peak" ? "Race simulation: treat each rep as a race 1km run. Stay controlled." : "Stay consistent — last rep should be as fast as first."}`;

  const exercises: GeneratedExercise[] = [
    { name: "Warm-up", sets: null, reps: null, weightKg: null, distanceM: 1000, durationSec: kmToSec(1, ctx.easyPaceSec), notes: "Easy jog + 4 strides", order: 0 },
    {
      name: `${proto.distM}m Intervals`,
      sets: proto.reps, reps: `${proto.distM}m`,
      weightKg: null, distanceM: proto.distM,
      durationSec: Math.round(kmToSec(proto.distM / 1000, workPace)),
      notes: `${fmtPace(workPace)} · ${recovMin}min jog recovery between`,
      order: 1,
    },
    { name: "Cool-down", sets: null, reps: null, weightKg: null, distanceM: 1000, durationSec: kmToSec(1, ctx.easyPaceSec), notes: "Very easy jog, shake out legs", order: 2 },
  ];

  return {
    title: `Intervals — ${proto.reps}×${proto.distM}m`,
    type: "intervals",
    description: desc,
    estimatedMinutes: mins,
    exercises,
  };
}

function buildStrengthLegs(ctx: AthleteContext, phase: PhaseType, weekNum: number): Omit<GeneratedWorkout, "date" | "order"> {
  const isHeavy = weekNum % 3 === 2;
  const variation = phase === "taper" ? "light" : isHeavy ? "heavy" : "moderate";

  const squat = strengthLoad(ctx.squatKg, phase, variation);
  const rdl = strengthLoad(ctx.deadliftKg * 0.75, phase, variation); // RDL ~75% of deadlift
  const bulg = strengthLoad(ctx.squatKg * 0.45, phase, variation); // Bulgarian split squat

  // Reps/sets scheme: base=5x5 strength, build=4x8 hypertrophy-strength, peak=3x5 heavy
  const schemes: Record<PhaseType, { sets: number; reps: string }> = {
    base:  { sets: 5, reps: "5" },
    build: { sets: 4, reps: "6–8" },
    peak:  { sets: 3, reps: "4–5" },
    taper: { sets: 3, reps: "5" },
  };
  const s = schemes[phase];

  const desc = `Leg strength session — foundational for sled push/pull and sandbag lunges. ` +
    `${phase === "base" ? "Focus on technique and building strength capacity." : ""}` +
    `${phase === "build" ? "Moderate loads with controlled tempo (3s down). Build resilience." : ""}` +
    `${phase === "peak" ? "Heavy but controlled. Maintain power. No grinding reps." : ""}` +
    `${phase === "taper" ? "Lighter load, maintain neuromuscular activation. No fatigue." : ""}` +
    ` Rest 2–3min between sets.`;

  const exercises: GeneratedExercise[] = [
    { name: "Back Squat", sets: s.sets, reps: s.reps, weightKg: squat, distanceM: null, durationSec: null, notes: `${variation} load · full depth · brace core`, order: 0 },
    { name: "Romanian Deadlift", sets: s.sets, reps: s.reps, weightKg: rdl, distanceM: null, durationSec: null, notes: "Hinge from hips · slight knee bend · feel hamstrings load", order: 1 },
    { name: "Bulgarian Split Squat", sets: 3, reps: "8 each", weightKg: bulg, distanceM: null, durationSec: null, notes: "Rear foot elevated · drive through front heel · key for lunge strength", order: 2 },
    { name: "Box Step-ups", sets: 3, reps: "10 each", weightKg: Math.round(bulg * 0.6), distanceM: null, durationSec: null, notes: "Controlled · mimics sandbag lunge mechanics", order: 3 },
    { name: "Single-leg Calf Raises", sets: 3, reps: "15 each", weightKg: null, distanceM: null, durationSec: null, notes: "Bodyweight or add load · running injury prevention", order: 4 },
  ];

  // Add sled-specific work in build/peak
  if (phase === "build" || phase === "peak") {
    exercises.push({
      name: "Goblet Squat Hold",
      sets: 3, reps: "45sec",
      weightKg: Math.round(ctx.farmersCarryKg * 2),
      distanceM: null, durationSec: 45,
      notes: "Deep squat isometric — bulletproofs knees for sled movements",
      order: exercises.length,
    });
  }

  return {
    title: "Leg Strength",
    type: "strength_legs",
    description: desc,
    estimatedMinutes: 55 + (phase === "base" ? 10 : 0),
    exercises,
  };
}

function buildStrengthUpper(ctx: AthleteContext, phase: PhaseType, weekNum: number): Omit<GeneratedWorkout, "date" | "order"> {
  const variation = phase === "taper" ? "light" : weekNum % 2 === 0 ? "moderate" : "heavy";

  const press = strengthLoad(ctx.benchKg, phase, variation);
  const row = strengthLoad(ctx.benchKg * 1.1, phase, variation); // rows typically slightly heavier than bench
  const ohp = strengthLoad(ctx.benchKg * 0.65, phase, variation);

  const schemes: Record<PhaseType, { sets: number; reps: string }> = {
    base:  { sets: 4, reps: "6–8" },
    build: { sets: 4, reps: "8–10" },
    peak:  { sets: 3, reps: "5–6" },
    taper: { sets: 3, reps: "6" },
  };
  const s = schemes[phase];

  const desc = `Upper body strength — builds SkiErg and Farmers Carry power. ` +
    `Balance pushing and pulling (critical for injury prevention in Hyrox). ` +
    `Rest 90sec–2min between sets.`;

  const exercises: GeneratedExercise[] = [
    { name: "Bench Press", sets: s.sets, reps: s.reps, weightKg: press, distanceM: null, durationSec: null, notes: "Full ROM · control the descent", order: 0 },
    { name: "Barbell Row", sets: s.sets, reps: s.reps, weightKg: row, distanceM: null, durationSec: null, notes: "Overhand · pull to lower chest · key for SkiErg power", order: 1 },
    { name: "Overhead Press", sets: 3, reps: "8–10", weightKg: ohp, distanceM: null, durationSec: null, notes: "Strict press · core tight · Wall Ball prep", order: 2 },
    { name: "Lat Pulldown / Pull-ups", sets: 3, reps: ctx.level === "beginner" ? "8 (assisted)" : "6–8", weightKg: null, distanceM: null, durationSec: null, notes: "Full hang to chin over bar · pulling strength for sled and SkiErg", order: 3 },
    { name: "Farmers Carry", sets: 3, reps: "40m", weightKg: Math.round(ctx.farmersCarryKg * (phase === "peak" ? 1.1 : 0.9)), distanceM: 40, durationSec: null, notes: `Race weight is ${ctx.farmersCarryKg}kg/hand · keep shoulders packed`, order: 4 },
  ];

  if (phase === "build" || phase === "peak") {
    exercises.push({
      name: "SkiErg",
      sets: 4, reps: "250m",
      weightKg: null, distanceM: 250,
      durationSec: null,
      notes: "All-out effort · 90sec rest · race-specific upper pulling power",
      order: exercises.length,
    });
  }

  return {
    title: "Upper Strength + SkiErg",
    type: "strength_upper",
    description: desc,
    estimatedMinutes: 55,
    exercises,
  };
}

function buildHyroxCircuit(ctx: AthleteContext, phase: PhaseType, weekNum: number): Omit<GeneratedWorkout, "date" | "order"> {
  const vol = phaseVolume(phase);
  const isHeavy = phase === "build" || phase === "peak";

  // Scale station volumes by phase: base=50%, build=75%, peak=100%, taper=50%
  const stationScale: Record<PhaseType, number> = { base: 0.50, build: 0.75, peak: 1.0, taper: 0.50 };
  const scale = stationScale[phase];

  // Run between stations mimics race structure
  const runDistM = phase === "peak" ? 1000 : 500;
  const numRuns = phase === "peak" ? 4 : 3;
  const runPace = ctx.racePaceSec + 30; // slightly easier than race pace

  const desc = `Hyrox Circuit — ${phase === "peak" ? "full race-intensity" : "skill and conditioning"} session. ` +
    `Run ${numRuns} x ${runDistM}m between stations at ${fmtPace(runPace)}. ` +
    `${phase === "base" ? "Focus is technique on every station — quality over speed." : ""}` +
    `${phase === "build" ? "Build pace. Aim to match target station splits." : ""}` +
    `${phase === "peak" ? "Race simulation. Hit your target splits. Treat it like a race." : ""}` +
    `${phase === "taper" ? "Light touch. Keep technique sharp, no fatigue." : ""}` +
    ` Rest 3–4min between full rounds. Log all splits.`;

  // Scale distances
  const skiDist = Math.round(1000 * scale);
  const sledPushDist = Math.round(50 * scale);
  const sledPullDist = Math.round(50 * scale);
  const burpeeDist = Math.round(80 * scale);
  const rowDist = Math.round(1000 * scale);
  const farmDist = Math.round(200 * scale);
  const lungesDist = Math.round(100 * scale);
  const wallBallReps = Math.round(100 * scale);

  const sledPushWeight = Math.round(ctx.sledPushKg * (isHeavy ? 1.0 : 0.7));
  const sledPullWeight = Math.round(ctx.sledPullKg * (isHeavy ? 1.0 : 0.7));

  const exercises: GeneratedExercise[] = [
    { name: `Run (×${numRuns} between stations)`, sets: numRuns, reps: `${runDistM}m`, weightKg: null, distanceM: runDistM, durationSec: Math.round(runDistM / 1000 * runPace), notes: `${fmtPace(runPace)} — race effort`, order: 0 },
    { name: "SkiErg", sets: 1, reps: `${skiDist}m`, weightKg: null, distanceM: skiDist, durationSec: null, notes: "Drive from hips · arms pull to thighs · target race pace effort", order: 1 },
    { name: "Sled Push", sets: 1, reps: `${sledPushDist}m`, weightKg: sledPushWeight, distanceM: sledPushDist, durationSec: null, notes: `${sledPushWeight}kg (race: ${ctx.sledPushKg}kg) · low hips · short powerful steps`, order: 2 },
    { name: "Sled Pull", sets: 1, reps: `${sledPullDist}m`, weightKg: sledPullWeight, distanceM: sledPullDist, durationSec: null, notes: `${sledPullWeight}kg · face sled · pull hand over hand · glutes and lats`, order: 3 },
    { name: "Burpee Broad Jump", sets: 1, reps: `${burpeeDist}m`, weightKg: null, distanceM: burpeeDist, durationSec: null, notes: "Chest to floor · explosive jump forward · stay low on landing", order: 4 },
    { name: "Rowing", sets: 1, reps: `${rowDist}m`, weightKg: null, distanceM: rowDist, durationSec: null, notes: "Drive with legs (60%) · lean back · pull (40%) · ratio matters", order: 5 },
    { name: "Farmers Carry", sets: 1, reps: `${farmDist}m`, weightKg: ctx.farmersCarryKg, distanceM: farmDist, durationSec: null, notes: `${ctx.farmersCarryKg}kg/hand (race weight) · shoulders packed · tall posture`, order: 6 },
    { name: "Sandbag Lunges", sets: 1, reps: `${lungesDist}m`, weightKg: ctx.sandbagKg, distanceM: lungesDist, durationSec: null, notes: `${ctx.sandbagKg}kg · back knee to floor · keep torso upright`, order: 7 },
    { name: "Wall Balls", sets: 1, reps: String(wallBallReps), weightKg: ctx.wallBallKg, distanceM: null, durationSec: null, notes: `${ctx.wallBallKg}kg · squat below parallel · hit target every rep · break into sets of 20–25`, order: 8 },
  ];

  return {
    title: phase === "peak" ? "Full Hyrox Simulation" : `Hyrox Circuit (${Math.round(scale * 100)}%)`,
    type: "hyrox_circuit",
    description: desc,
    estimatedMinutes: 60 + (phase === "peak" ? 30 : 0),
    exercises,
  };
}

function buildHyroxSimulation(ctx: AthleteContext, phase: PhaseType, weekNum: number): Omit<GeneratedWorkout, "date" | "order"> {
  // Full race simulation at target pace — only appropriate in build/peak
  const desc = `Full Hyrox Race Simulation — complete race format at TARGET pace. ` +
    `8 × 1km runs at ${fmtPace(ctx.racePaceSec + 10)}, all 8 stations at race weight. ` +
    `This is the most important session in your training. Treat it exactly like race day. ` +
    `Wear your race kit. Log every split. Total time target: ${Math.floor(ctx.targetFinishSec / 60)}:${String(ctx.targetFinishSec % 60).padStart(2, "0")}. ` +
    `Recovery: full day off the next day.`;

  const runDurationSec = Math.round(1000 / 1000 * (ctx.racePaceSec + 10));

  const exercises: GeneratedExercise[] = [
    { name: "1km Run (×8)", sets: 8, reps: "1km", weightKg: null, distanceM: 1000, durationSec: runDurationSec, notes: `${fmtPace(ctx.racePaceSec + 10)} — race effort`, order: 0 },
    { name: "SkiErg", sets: 1, reps: "1000m", weightKg: null, distanceM: 1000, durationSec: null, notes: "Race weight · race pace · log split", order: 1 },
    { name: "Sled Push", sets: 1, reps: "50m", weightKg: ctx.sledPushKg, distanceM: 50, durationSec: null, notes: `${ctx.sledPushKg}kg — full race weight`, order: 2 },
    { name: "Sled Pull", sets: 1, reps: "50m", weightKg: ctx.sledPullKg, distanceM: 50, durationSec: null, notes: `${ctx.sledPullKg}kg — full race weight`, order: 3 },
    { name: "Burpee Broad Jump", sets: 1, reps: "80m", weightKg: null, distanceM: 80, durationSec: null, notes: "Pace yourself — biggest fatigue trap in Hyrox", order: 4 },
    { name: "Rowing", sets: 1, reps: "1000m", weightKg: null, distanceM: 1000, durationSec: null, notes: "Race pace row · damper setting 4–5", order: 5 },
    { name: "Farmers Carry", sets: 1, reps: "200m", weightKg: ctx.farmersCarryKg, distanceM: 200, durationSec: null, notes: `${ctx.farmersCarryKg}kg/hand · race weight`, order: 6 },
    { name: "Sandbag Lunges", sets: 1, reps: "100m", weightKg: ctx.sandbagKg, distanceM: 100, durationSec: null, notes: `${ctx.sandbagKg}kg · every rep counts`, order: 7 },
    { name: "Wall Balls", sets: 1, reps: "100", weightKg: ctx.wallBallKg, distanceM: null, durationSec: null, notes: `${ctx.wallBallKg}kg · aim for sets of 20–25 without breaking`, order: 8 },
  ];

  return {
    title: "Race Simulation — Full Hyrox",
    type: "hyrox_simulation",
    description: desc,
    estimatedMinutes: Math.round(ctx.targetFinishSec / 60) + 20,
    exercises,
  };
}

function buildActiveRecovery(ctx: AthleteContext): Omit<GeneratedWorkout, "date" | "order"> {
  const options = [
    {
      title: "Active Recovery — Mobility + Walk",
      desc: "20–30min easy walk or light cycle. Full-body mobility routine: hip flexors, thoracic spine, hamstrings, calves. Foam roll quads, ITB, glutes. This session is as important as hard training — it's when your body repairs and gets stronger.",
      exercises: [
        { name: "Easy Walk or Light Cycle", sets: null, reps: null, weightKg: null, distanceM: null, durationSec: 1800, notes: "Zone 1 only — barely elevated HR", order: 0 },
        { name: "Hip Flexor Stretch", sets: 3, reps: "60sec each", weightKg: null, distanceM: null, durationSec: 60, notes: "Couch stretch — vital after hard running", order: 1 },
        { name: "Foam Roll", sets: null, reps: "10min", weightKg: null, distanceM: null, durationSec: 600, notes: "Quads, ITB, glutes, calves", order: 2 },
        { name: "Thoracic Spine Mobility", sets: 3, reps: "10", weightKg: null, distanceM: null, durationSec: null, notes: "Cat-cow, thread the needle — SkiErg and Row prep", order: 3 },
      ],
      mins: 45,
    },
    {
      title: "Active Recovery — Swim / Yoga",
      desc: "30min easy swim or yoga session. Zero impact on joints. Focus on breathing and parasympathetic recovery. Avoid any intensity.",
      exercises: [
        { name: "Easy Swim or Yoga", sets: null, reps: null, weightKg: null, distanceM: null, durationSec: 1800, notes: "Conversational effort max — recovery only", order: 0 },
        { name: "Breathing Practice", sets: null, reps: "5min", weightKg: null, distanceM: null, durationSec: 300, notes: "Box breathing 4-4-4-4 — activates parasympathetic system", order: 1 },
      ],
      mins: 35,
    },
  ];
  const opt = options[Math.floor(Math.random() * options.length)];
  return { title: opt.title, type: "active_recovery", description: opt.desc, estimatedMinutes: opt.mins, exercises: opt.exercises };
}

function buildRest(): Omit<GeneratedWorkout, "date" | "order"> {
  return {
    title: "Rest Day",
    type: "rest",
    description: "Complete rest. Sleep 8+ hours. Prioritise nutrition — protein 1.8g/kg bodyweight, hydrate well. Your fitness gains happen during recovery, not during training. Resist the urge to train.",
    estimatedMinutes: 0,
    exercises: [],
  };
}

// ─── Taper-specific easy run ──────────────────────────────────────────────────

function buildEasyRun(ctx: AthleteContext, phase: PhaseType, weekNum: number): Omit<GeneratedWorkout, "date" | "order"> {
  const distKm = ctx.level === "beginner" ? 4 : ctx.level === "intermediate" ? 6 : 8;
  return {
    title: `Easy Run — ${distKm}km`,
    type: "long_run",
    description: `${distKm}km easy run at ${fmtPace(ctx.easyPaceSec + 15)}. Zone 1–2 only. This is not the week to push — your fitness is locked in, now you just need to stay fresh. Include 4 x 20sec strides at the end to keep legs sharp.`,
    estimatedMinutes: Math.round(kmToSec(distKm, ctx.easyPaceSec + 15) / 60) + 5,
    exercises: [
      { name: "Easy Run", sets: null, reps: null, weightKg: null, distanceM: distKm * 1000, durationSec: kmToSec(distKm, ctx.easyPaceSec + 15), notes: "Zone 1–2 only, very comfortable", order: 0 },
      { name: "Strides", sets: 4, reps: "20sec", weightKg: null, distanceM: null, durationSec: 20, notes: "Fast but relaxed — keep legs sharp without fatigue", order: 1 },
    ],
  };
}

// ─── Main generator ───────────────────────────────────────────────────────────

export function generatePlan(
  profile: ProfileInput,
  startDate: string,
  raceDate: string
): GeneratedPlan {
  const ctx = deriveAthleteContext(profile);

  const start = new Date(startDate);
  const end = new Date(raceDate);
  const msPerDay = 86400000;
  const totalDays = Math.max(7, Math.round((end.getTime() - start.getTime()) / msPerDay));
  const totalWeeks = Math.ceil(totalDays / 7);

  const targetMin = Math.floor(ctx.targetFinishSec / 60);
  const targetSec = ctx.targetFinishSec % 60;
  const targetStr = `${targetMin}:${String(targetSec).padStart(2, "0")}`;
  const category = profile.targetCategory ?? "open";

  const planName = `${totalWeeks}-Week Hyrox Plan — ${targetStr} ${category.charAt(0).toUpperCase() + category.slice(1)}`;
  const planDesc = `${totalWeeks}-week periodised Hyrox plan for ${ctx.level} athletes targeting ${targetStr} in the ${category} category. Includes ${Math.round(totalWeeks * 0.35)} weeks base, ${Math.round(totalWeeks * 0.35)} weeks build, ${Math.round(totalWeeks * 0.20)} weeks peak, ${Math.round(totalWeeks * 0.10)} weeks taper.`;

  const workouts: GeneratedWorkout[] = [];

  for (let day = 0; day < totalDays; day++) {
    const date = new Date(start.getTime() + day * msPerDay);
    const dateStr = date.toISOString().split("T")[0];
    const weekNum = Math.floor(day / 7) + 1; // 1-indexed
    const dayOfWeek = date.getDay(); // 0=Sun

    const phase = getPhase(weekNum, totalWeeks);
    const template = weekTemplate(ctx.level, phase, weekNum);
    const sessionType = template[dayOfWeek];

    let sessionData: Omit<GeneratedWorkout, "date" | "order">;

    switch (sessionType) {
      case "long_run":
        sessionData = buildLongRun(ctx, phase, weekNum);
        break;
      case "tempo_run":
        sessionData = buildTempoRun(ctx, phase, weekNum);
        break;
      case "intervals":
        sessionData = buildIntervals(ctx, phase, weekNum);
        break;
      case "strength_legs":
        sessionData = buildStrengthLegs(ctx, phase, weekNum);
        break;
      case "strength_upper":
        sessionData = buildStrengthUpper(ctx, phase, weekNum);
        break;
      case "hyrox_circuit":
        sessionData = buildHyroxCircuit(ctx, phase, weekNum);
        break;
      case "hyrox_simulation":
        // Only do full simulation in build/peak; otherwise circuit
        sessionData = (phase === "build" || phase === "peak")
          ? buildHyroxSimulation(ctx, phase, weekNum)
          : buildHyroxCircuit(ctx, phase, weekNum);
        break;
      case "active_recovery":
        sessionData = buildActiveRecovery(ctx);
        break;
      case "rest":
      default:
        sessionData = buildRest();
        break;
    }

    // Override last 2 days before race to be pure rest
    if (day >= totalDays - 2) {
      sessionData = buildRest();
      sessionData = { ...sessionData, title: day === totalDays - 1 ? "Race Eve — Rest" : "Rest", description: day === totalDays - 1 ? "Race tomorrow. Rest completely. Eat well, hydrate, lay out your kit. Trust the training." : "Rest. Light walk only if you feel restless. Sleep is your biggest weapon." };
    }

    workouts.push({ date: dateStr, order: day, ...sessionData });
  }

  return {
    name: planName,
    description: planDesc,
    startDate,
    endDate: raceDate,
    workouts,
  };
}
