"use client";

import { useState } from "react";
import { X, Sparkles, AlertTriangle } from "lucide-react";
import { formatTime } from "@/lib/utils";

type Profile = {
  gender: string | null;
  targetHyroxTimeSeconds: number | null;
  targetCategory: string | null;
  targetRaceDate: string | null;
  fitnessLevel: string | null;
} | null;

export default function GeneratePlanModal({
  profile,
  onGenerate,
  onClose,
}: {
  profile: Profile;
  onGenerate: (weeks: number) => void;
  onClose: () => void;
}) {
  const [weeks, setWeeks] = useState(8);

  const noProfile = !profile;
  const noGoal = !profile?.targetHyroxTimeSeconds;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative bg-[#13131f] border border-white/15 rounded-2xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#FF4D00]/20 rounded-xl flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-[#FF4D00]" />
              </div>
              <div>
                <h2 className="text-white font-black text-lg">Generate AI Plan</h2>
                <p className="text-white/40 text-xs">Powered by Claude AI</p>
              </div>
            </div>
            <button onClick={onClose} className="text-white/40 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {(noProfile || noGoal) && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-5 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-yellow-300 text-sm font-medium">
                  {noProfile ? "Profile not set up" : "No race goal set"}
                </p>
                <p className="text-yellow-300/60 text-xs mt-0.5">
                  {noProfile
                    ? "Complete your profile first for a personalised plan"
                    : "Set a target time for the most accurate plan"}
                </p>
              </div>
            </div>
          )}

          {profile && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-5 space-y-2">
              <p className="text-white/50 text-xs font-medium uppercase tracking-wide">Plan will be based on</p>
              {profile.targetHyroxTimeSeconds && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Target time</span>
                  <span className="text-white font-semibold">{formatTime(profile.targetHyroxTimeSeconds)}</span>
                </div>
              )}
              {profile.targetCategory && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Category</span>
                  <span className="text-white font-semibold capitalize">{profile.targetCategory}</span>
                </div>
              )}
              {profile.fitnessLevel && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Fitness level</span>
                  <span className="text-white font-semibold capitalize">{profile.fitnessLevel}</span>
                </div>
              )}
              {profile.targetRaceDate && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Race date</span>
                  <span className="text-white font-semibold">
                    {new Date(profile.targetRaceDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="mb-6">
            <label className="text-white/70 text-sm font-medium mb-3 block">Plan duration</label>
            <div className="grid grid-cols-4 gap-2">
              {[4, 6, 8, 12].map((w) => (
                <button
                  key={w}
                  onClick={() => setWeeks(w)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                    weeks === w
                      ? "bg-[#FF4D00] border-[#FF4D00] text-white"
                      : "bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white/30"
                  }`}
                >
                  {w}w
                </button>
              ))}
            </div>
            <p className="text-white/30 text-xs mt-2">
              {weeks === 4 && "Best for athletes 4 weeks out from race"}
              {weeks === 6 && "Good balance of build and taper phases"}
              {weeks === 8 && "Recommended — full training block"}
              {weeks === 12 && "Complete periodised block for maximum gains"}
            </p>
          </div>

          <button
            onClick={() => onGenerate(weeks)}
            disabled={noProfile}
            className="w-full flex items-center justify-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-bold py-3.5 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-5 h-5" />
            Generate {weeks}-Week Plan
          </button>
          <p className="text-white/30 text-xs text-center mt-3">
            Generation takes ~30 seconds. This will replace your current plan.
          </p>
        </div>
      </div>
    </div>
  );
}
