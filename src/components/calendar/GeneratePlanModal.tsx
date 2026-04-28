"use client";

import { useState, useEffect } from "react";
import { X, Sparkles, AlertTriangle, Calendar, ChevronDown } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { HYROX_EVENTS } from "@/lib/hyroxEvents";
import { format, addDays, differenceInWeeks } from "date-fns";

type Profile = {
  gender: string | null;
  targetHyroxTimeSeconds: number | null;
  targetCategory: string | null;
  targetRaceDate: string | null;
  fitnessLevel: string | null;
} | null;

type SavedEvent = {
  eventId: string;
  going: boolean;
};

export default function GeneratePlanModal({
  profile,
  onGenerate,
  onClose,
}: {
  profile: Profile;
  onGenerate: (startDate: string, raceDate: string) => void;
  onClose: () => void;
}) {
  const today = format(new Date(), "yyyy-MM-dd");
  const defaultStart = format(addDays(new Date(), 1), "yyyy-MM-dd");

  const [startDate, setStartDate] = useState(defaultStart);
  const [raceDate, setRaceDate] = useState(profile?.targetRaceDate?.slice(0, 10) ?? "");
  const [savedEvents, setSavedEvents] = useState<SavedEvent[]>([]);
  const [showEventPicker, setShowEventPicker] = useState(false);

  useEffect(() => {
    fetch("/api/events")
      .then((r) => r.json())
      .then((data: SavedEvent[]) => {
        if (Array.isArray(data)) setSavedEvents(data);
      })
      .catch(() => {});
  }, []);

  const goingEvents = savedEvents
    .filter((e) => e.going)
    .map((e) => HYROX_EVENTS.find((ev) => ev.id === e.eventId))
    .filter(Boolean);

  const noProfile = !profile;

  const weeks =
    raceDate && startDate && raceDate > startDate
      ? Math.max(1, differenceInWeeks(new Date(raceDate), new Date(startDate)))
      : null;

  const valid = !noProfile && !!raceDate && !!startDate && raceDate > startDate;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative bg-[#13131f] border border-white/15 rounded-2xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#FF4D00]/20 rounded-xl flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-[#FF4D00]" />
              </div>
              <div>
                <h2 className="text-white font-black text-lg">Generate AI Plan</h2>
                <p className="text-white/40 text-xs">Expert-built · personalised to your profile</p>
              </div>
            </div>
            <button onClick={onClose} className="text-white/40 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Profile warning */}
          {noProfile && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-5 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
              <p className="text-yellow-300 text-sm">Complete your profile first for a personalised plan</p>
            </div>
          )}

          {/* Profile summary */}
          {profile && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-5 space-y-1.5">
              <p className="text-white/40 text-xs font-medium uppercase tracking-wide mb-2">Plan based on</p>
              {profile.targetHyroxTimeSeconds && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Target time</span>
                  <span className="text-white font-semibold">{formatTime(profile.targetHyroxTimeSeconds)}</span>
                </div>
              )}
              {profile.fitnessLevel && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Fitness level</span>
                  <span className="text-white font-semibold capitalize">{profile.fitnessLevel}</span>
                </div>
              )}
              {profile.targetCategory && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Category</span>
                  <span className="text-white font-semibold capitalize">{profile.targetCategory}</span>
                </div>
              )}
            </div>
          )}

          {/* Race date */}
          <div className="mb-4">
            <label className="text-white/70 text-sm font-medium mb-2 block flex items-center gap-2">
              <Calendar className="w-4 h-4" /> Race date
            </label>

            {/* Saved "I'm going" events */}
            {goingEvents.length > 0 && (
              <div className="mb-2">
                <p className="text-white/40 text-xs mb-1.5">Your registered races</p>
                <div className="space-y-1.5">
                  {goingEvents.map((ev) => {
                    if (!ev) return null;
                    const selected = raceDate === ev.endDate;
                    return (
                      <button
                        key={ev.id}
                        onClick={() => setRaceDate(ev.endDate)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm transition-all ${
                          selected
                            ? "bg-green-500/20 border-green-500/40 text-green-300"
                            : "bg-white/5 border-white/10 text-white/70 hover:border-white/30 hover:text-white"
                        }`}
                      >
                        <span className="font-semibold truncate">{ev.name}</span>
                        <span className="text-xs opacity-70 ml-2 shrink-0">
                          {format(new Date(ev.endDate), "d MMM yyyy")}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 my-3">
                  <div className="flex-1 h-px bg-white/10" />
                  <span className="text-white/30 text-xs">or pick manually</span>
                  <div className="flex-1 h-px bg-white/10" />
                </div>
              </div>
            )}

            <input
              type="date"
              value={raceDate}
              min={format(addDays(new Date(), 7), "yyyy-MM-dd")}
              onChange={(e) => setRaceDate(e.target.value)}
              className="w-full bg-white/8 border border-white/15 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#FF4D00]/60 text-sm [color-scheme:dark]"
            />
          </div>

          {/* Start date */}
          <div className="mb-6">
            <label className="text-white/70 text-sm font-medium mb-2 block">Training start date</label>
            <input
              type="date"
              value={startDate}
              min={today}
              max={raceDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-white/8 border border-white/15 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#FF4D00]/60 text-sm [color-scheme:dark]"
            />
          </div>

          {/* Duration summary */}
          {weeks !== null && (
            <div className="mb-5 bg-[#FF4D00]/10 border border-[#FF4D00]/20 rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-white/60 text-sm">Plan duration</span>
              <span className="text-[#FF4D00] font-black text-lg">{weeks} weeks</span>
            </div>
          )}

          {raceDate && startDate && raceDate <= startDate && (
            <p className="text-red-400 text-xs mb-4 text-center">Race date must be after start date</p>
          )}

          <button
            onClick={() => valid && onGenerate(startDate, raceDate)}
            disabled={!valid}
            className="w-full flex items-center justify-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-bold py-3.5 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-5 h-5" />
            {weeks ? `Generate ${weeks}-Week Plan` : "Generate Plan"}
          </button>
          <p className="text-white/30 text-xs text-center mt-3">
            Generation takes ~30–60s. This will replace your current plan.
          </p>
        </div>
      </div>
    </div>
  );
}
