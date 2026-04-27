import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function parseTimeToSeconds(timeStr: string): number {
  const parts = timeStr.split(":").map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0];
}

export function formatPace(secondsPerKm: number): string {
  const m = Math.floor(secondsPerKm / 60);
  const s = Math.round(secondsPerKm % 60);
  return `${m}:${String(s).padStart(2, "0")}/km`;
}

// Hyrox: 8 x 1km runs + 8 stations
// Target total = sum of 8 runs + sum of 8 stations
export function calculateHyroxSplits(targetTotalSeconds: number, gender: string) {
  // Research-based split distribution for sub-60 Men's Open
  // ~55% time on runs, ~45% on stations
  const runProportion = 0.55;
  const totalRunSeconds = Math.round(targetTotalSeconds * runProportion);
  const totalStationSeconds = targetTotalSeconds - totalRunSeconds;

  const avgKmPaceSeconds = Math.round(totalRunSeconds / 8);

  // Station weights (approximate proportion of total station time)
  const stationWeights = {
    skiErg: 0.14,       // 1000m SkiErg
    sledPush: 0.16,     // 50m Sled Push (heaviest)
    sledPull: 0.14,     // 50m Sled Pull
    burpeeBroadJump: 0.11, // 80m Burpee Broad Jumps
    rowing: 0.15,       // 1000m Row
    farmersCarry: 0.08, // 200m Farmers Carry
    sandbagLunges: 0.12, // 100m Sandbag Lunges
    wallBalls: 0.10,    // 100 Wall Balls
  };

  // Gender-adjusted (women's loads lighter → faster)
  const genderFactor = gender === "female" ? 0.95 : 1.0;

  const stations = Object.entries(stationWeights).map(([key, weight]) => ({
    key,
    seconds: Math.round(totalStationSeconds * weight * genderFactor),
  }));

  return {
    avgKmPaceSeconds,
    totalRunSeconds,
    totalStationSeconds,
    stations,
    totalSeconds: targetTotalSeconds,
  };
}

export const INSPIRATIONAL_QUOTES = [
  { quote: "The pain you feel today will be the strength you feel tomorrow.", author: "Arnold Schwarzenegger" },
  { quote: "Don't count the days, make the days count.", author: "Muhammad Ali" },
  { quote: "It never gets easier, you just get better.", author: "Unknown" },
  { quote: "Your body can stand almost anything. It's your mind that you have to convince.", author: "Unknown" },
  { quote: "The only bad workout is the one that didn't happen.", author: "Unknown" },
  { quote: "Sweat is just fat crying.", author: "Unknown" },
  { quote: "Wake up with determination. Go to bed with satisfaction.", author: "Unknown" },
  { quote: "Train insane or remain the same.", author: "Unknown" },
  { quote: "Hyrox is not just a race. It's a statement.", author: "HYROX" },
  { quote: "Every rep, every run — it all adds up.", author: "Unknown" },
  { quote: "Champions aren't made in gyms. Champions are made from something they have deep inside them.", author: "Muhammad Ali" },
  { quote: "The harder the battle, the sweeter the victory.", author: "Les Brown" },
  { quote: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { quote: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
  { quote: "The difference between a goal and a dream is a deadline.", author: "Steve Smith" },
];

export function getDailyQuote(): { quote: string; author: string } {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return INSPIRATIONAL_QUOTES[dayOfYear % INSPIRATIONAL_QUOTES.length];
}

export const WORKOUT_TYPES = [
  { value: "long_run", label: "Long Run", color: "bg-blue-500", icon: "🏃" },
  { value: "tempo_run", label: "Tempo Run", color: "bg-orange-500", icon: "⚡" },
  { value: "intervals", label: "Intervals / VO₂ Max", color: "bg-red-500", icon: "🔥" },
  { value: "strength_legs", label: "Strength – Legs", color: "bg-purple-500", icon: "🦵" },
  { value: "strength_upper", label: "Strength – Upper", color: "bg-indigo-500", icon: "💪" },
  { value: "hyrox_circuit", label: "Hyrox Circuit", color: "bg-yellow-500", icon: "🏋️" },
  { value: "hyrox_simulation", label: "Hyrox Simulation", color: "bg-green-500", icon: "🎯" },
  { value: "active_recovery", label: "Active Recovery", color: "bg-teal-500", icon: "🧘" },
  { value: "rest", label: "Rest Day", color: "bg-gray-400", icon: "😴" },
];

export function getWorkoutType(value: string) {
  return WORKOUT_TYPES.find((t) => t.value === value) ?? WORKOUT_TYPES[0];
}
