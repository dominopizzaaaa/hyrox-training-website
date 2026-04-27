"use client";

import { useState, useEffect } from "react";
import { formatTime, parseTimeToSeconds, calculateHyroxSplits, formatPace } from "@/lib/utils";
import { Target, RefreshCw, Info, Save } from "lucide-react";
import toast from "react-hot-toast";

const STATIONS = [
  { key: "skiErg", label: "SkiErg", desc: "1,000m", icon: "⛷️" },
  { key: "sledPush", label: "Sled Push", desc: "50m", icon: "🛷" },
  { key: "sledPull", label: "Sled Pull", desc: "50m", icon: "💪" },
  { key: "burpeeBroadJump", label: "Burpee Broad Jump", desc: "80m", icon: "🐸" },
  { key: "rowing", label: "Rowing", desc: "1,000m", icon: "🚣" },
  { key: "farmersCarry", label: "Farmers Carry", desc: "200m", icon: "🏋️" },
  { key: "sandbagLunges", label: "Sandbag Lunges", desc: "100m", icon: "🎒" },
  { key: "wallBalls", label: "Wall Balls", desc: "100 reps", icon: "🏀" },
];

const REFERENCE_TIMES = {
  "open_male": { total: 3600, label: "Men's Open Sub-60" },
  "open_female": { total: 4200, label: "Women's Open Sub-70" },
  "pro_male": { total: 3000, label: "Men's Pro Sub-50" },
  "pro_female": { total: 3300, label: "Women's Pro Sub-55" },
};

export default function GoalsPage() {
  const [profile, setProfile] = useState<{ targetHyroxTimeSeconds?: number; targetCategory?: string; gender?: string } | null>(null);
  const [targetInput, setTargetInput] = useState("1:00:00");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [splits, setSplits] = useState(() => calculateHyroxSplits(3600, "male"));
  const [manualOverrides, setManualOverrides] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((p) => {
        setProfile(p);
        if (p.targetHyroxTimeSeconds) {
          setTargetInput(formatTime(p.targetHyroxTimeSeconds));
          setSplits(calculateHyroxSplits(p.targetHyroxTimeSeconds, p.gender ?? "male"));
        }
        if (p.gender) setGender(p.gender);
      });
  }, []);

  function recalculate(targetSecs: number, g: string) {
    const base = calculateHyroxSplits(targetSecs, g);
    // Apply overrides proportionally
    const overrideTotal = Object.values(manualOverrides).reduce((a, b) => a + b, 0);
    const overrideKeys = Object.keys(manualOverrides);
    const remainingSecs = targetSecs - base.avgKmPaceSeconds * 8 - overrideTotal;

    const newStations = base.stations.map((s) => ({
      ...s,
      seconds: overrideKeys.includes(s.key)
        ? manualOverrides[s.key]
        : s.seconds,
    }));

    return { ...base, stations: newStations };
  }

  function handleTargetChange(val: string) {
    setTargetInput(val);
    try {
      const secs = parseTimeToSeconds(val);
      if (secs > 0 && secs < 86400) {
        setSplits(recalculate(secs, gender));
      }
    } catch {
      // ignore parse errors mid-typing
    }
  }

  function handleStationOverride(key: string, timeStr: string) {
    try {
      const secs = parseTimeToSeconds(timeStr);
      if (secs <= 0) return;
      const newOverrides = { ...manualOverrides, [key]: secs };
      setManualOverrides(newOverrides);

      // Recalculate total and run pace
      const totalSec = parseTimeToSeconds(targetInput);
      const stationTotal = splits.stations.reduce((acc, s) => {
        return acc + (newOverrides[s.key] ?? s.seconds);
      }, 0);
      const runTotal = totalSec - stationTotal;
      const avgKmPace = Math.round(runTotal / 8);

      setSplits((prev) => ({
        ...prev,
        avgKmPaceSeconds: avgKmPace,
        totalRunSeconds: runTotal,
        totalStationSeconds: stationTotal,
        stations: prev.stations.map((s) => ({
          ...s,
          seconds: newOverrides[s.key] ?? s.seconds,
        })),
      }));

      // Update the displayed total
      setTargetInput(formatTime(totalSec));
    } catch {
      // ignore
    }
  }

  function resetStation(key: string) {
    const newOverrides = { ...manualOverrides };
    delete newOverrides[key];
    setManualOverrides(newOverrides);
    const secs = parseTimeToSeconds(targetInput);
    setSplits(calculateHyroxSplits(secs, gender));
  }

  async function saveGoal() {
    const totalSec = parseTimeToSeconds(targetInput);
    await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetHyroxTimeSeconds: totalSec, gender }),
    });
    toast.success("Goal saved!");
  }

  const totalSec = parseTimeToSeconds(targetInput) || 3600;
  const stationTotal = splits.stations.reduce((a, s) => a + s.seconds, 0);
  const runTotal = splits.avgKmPaceSeconds * 8;
  const calculatedTotal = stationTotal + runTotal;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Target className="w-8 h-8 text-[#FF4D00]" />
          Race Goal Calculator
        </h1>
        <p className="text-white/50 mt-1">Set your target time and see your per-station split goals. Adjust any station and the runs auto-update.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: target config */}
        <div className="space-y-5">
          {/* Target input */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <h2 className="text-white font-bold mb-4">Target Time</h2>

            <div className="mb-4">
              <label className="text-white/60 text-sm mb-1 block">Gender</label>
              <div className="flex gap-2">
                {(["male", "female"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => {
                      setGender(g);
                      const secs = parseTimeToSeconds(targetInput);
                      setSplits(calculateHyroxSplits(secs, g));
                    }}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all ${
                      gender === g
                        ? "bg-[#FF4D00] border-[#FF4D00] text-white"
                        : "bg-white/5 border-white/10 text-white/60 hover:text-white"
                    }`}
                  >
                    {g === "male" ? "Male" : "Female"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-white/60 text-sm mb-1 block">Finish time (H:MM:SS)</label>
              <input
                value={targetInput}
                onChange={(e) => handleTargetChange(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white text-xl font-mono font-bold text-center focus:outline-none focus:border-[#FF4D00]/60 transition-colors"
                placeholder="1:00:00"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {Object.entries(REFERENCE_TIMES)
                .filter(([k]) => k.includes(gender))
                .map(([k, ref]) => (
                  <button
                    key={k}
                    onClick={() => {
                      setTargetInput(formatTime(ref.total));
                      setManualOverrides({});
                      setSplits(calculateHyroxSplits(ref.total, gender));
                    }}
                    className="text-xs bg-white/5 border border-white/10 hover:border-[#FF4D00]/30 text-white/60 hover:text-white rounded-lg px-3 py-2 transition-all"
                  >
                    {ref.label}
                  </button>
                ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <h2 className="text-white font-bold mb-4">Time Breakdown</h2>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-white/60">Running (8 × 1km)</span>
                  <span className="text-white font-semibold">{formatTime(runTotal)}</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${(runTotal / calculatedTotal) * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-white/60">Stations (8 total)</span>
                  <span className="text-white font-semibold">{formatTime(stationTotal)}</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#FF4D00] rounded-full"
                    style={{ width: `${(stationTotal / calculatedTotal) * 100}%` }}
                  />
                </div>
              </div>
              <div className="border-t border-white/10 pt-3 flex justify-between">
                <span className="text-white/60 text-sm">Total</span>
                <span className="text-white font-black text-lg">{formatTime(calculatedTotal)}</span>
              </div>
            </div>

            <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
              <p className="text-blue-300 text-sm font-medium">Avg km pace</p>
              <p className="text-white font-black text-xl">{formatPace(splits.avgKmPaceSeconds)}</p>
            </div>
          </div>

          <button
            onClick={saveGoal}
            className="w-full flex items-center justify-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-bold py-3 rounded-xl transition-all"
          >
            <Save className="w-4 h-4" />
            Save Goal
          </button>
        </div>

        {/* Right: station splits */}
        <div className="lg:col-span-2">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-bold">Station Split Targets</h2>
              <div className="flex items-center gap-2 text-white/30 text-xs">
                <Info className="w-3.5 h-3.5" />
                Edit any cell — runs auto-adjust
              </div>
            </div>

            {/* Run splits */}
            <div className="mb-5 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-300 font-semibold">🏃 Each 1km Run</p>
                  <p className="text-blue-300/60 text-xs">×8 runs = {formatTime(runTotal)} total</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-black text-xl">{formatTime(splits.avgKmPaceSeconds)}</p>
                  <p className="text-blue-300/60 text-xs">{formatPace(splits.avgKmPaceSeconds)}</p>
                </div>
              </div>
            </div>

            {/* Station rows */}
            <div className="space-y-3">
              {STATIONS.map((station, i) => {
                const stationSplit = splits.stations.find((s) => s.key === station.key);
                const seconds = stationSplit?.seconds ?? 0;
                const isOverridden = manualOverrides[station.key] !== undefined;
                const pct = calculatedTotal > 0 ? (seconds / calculatedTotal) * 100 : 0;

                return (
                  <StationRow
                    key={station.key}
                    station={station}
                    seconds={seconds}
                    pct={pct}
                    isOverridden={isOverridden}
                    index={i + 1}
                    onChange={(val) => handleStationOverride(station.key, val)}
                    onReset={() => resetStation(station.key)}
                    gender={gender}
                  />
                );
              })}
            </div>

            <div className="mt-5 border-t border-white/10 pt-4 flex justify-between items-center">
              <span className="text-white/50 text-sm">Total target</span>
              <span className={`font-black text-xl ${Math.abs(calculatedTotal - totalSec) > 30 ? "text-yellow-400" : "text-green-400"}`}>
                {formatTime(calculatedTotal)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const MEN_WEIGHTS: Record<string, string> = {
  skiErg: "",
  sledPush: "152kg",
  sledPull: "103kg",
  burpeeBroadJump: "",
  rowing: "",
  farmersCarry: "2×24kg",
  sandbagLunges: "20kg",
  wallBalls: "6kg to 3m",
};
const WOMEN_WEIGHTS: Record<string, string> = {
  skiErg: "",
  sledPush: "102kg",
  sledPull: "78kg",
  burpeeBroadJump: "",
  rowing: "",
  farmersCarry: "2×16kg",
  sandbagLunges: "10kg",
  wallBalls: "4kg to 3m",
};

function StationRow({
  station,
  seconds,
  pct,
  isOverridden,
  index,
  onChange,
  onReset,
  gender,
}: {
  station: { key: string; label: string; desc: string; icon: string };
  seconds: number;
  pct: number;
  isOverridden: boolean;
  index: number;
  onChange: (val: string) => void;
  onReset: () => void;
  gender: string;
}) {
  const [editing, setEditing] = useState(false);
  const [editVal, setEditVal] = useState(formatTime(seconds));

  const weights = gender === "female" ? WOMEN_WEIGHTS : MEN_WEIGHTS;

  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl transition-all ${isOverridden ? "bg-[#FF4D00]/10 border border-[#FF4D00]/20" : "bg-white/3 hover:bg-white/6"}`}>
      <span className="text-2xl w-8 text-center flex-shrink-0">{station.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-white/30 text-xs">S{index}</span>
          <span className="text-white text-sm font-semibold">{station.label}</span>
          <span className="text-white/30 text-xs">{station.desc}</span>
          {weights[station.key] && (
            <span className="text-[#FF4D00] text-xs font-medium">{weights[station.key]}</span>
          )}
          {isOverridden && (
            <button
              onClick={onReset}
              className="text-white/30 hover:text-white/60 transition-colors"
              title="Reset to calculated"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-[#FF4D00] rounded-full" style={{ width: `${Math.min(pct * 3, 100)}%` }} />
          </div>
          <span className="text-white/30 text-xs">{pct.toFixed(1)}%</span>
        </div>
      </div>
      <div className="flex-shrink-0">
        {editing ? (
          <input
            autoFocus
            value={editVal}
            onChange={(e) => setEditVal(e.target.value)}
            onBlur={() => {
              setEditing(false);
              onChange(editVal);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setEditing(false);
                onChange(editVal);
              }
              if (e.key === "Escape") setEditing(false);
            }}
            className="w-20 bg-white/10 border border-[#FF4D00]/60 rounded-lg px-2 py-1 text-white text-sm font-mono text-center focus:outline-none"
          />
        ) : (
          <button
            onClick={() => {
              setEditVal(formatTime(seconds));
              setEditing(true);
            }}
            className={`w-20 text-right text-sm font-mono font-bold px-2 py-1 rounded-lg hover:bg-white/10 transition-colors ${isOverridden ? "text-[#FF4D00]" : "text-white"}`}
          >
            {formatTime(seconds)}
          </button>
        )}
      </div>
    </div>
  );
}
