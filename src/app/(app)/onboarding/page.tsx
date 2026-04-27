"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/auth";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import toast from "react-hot-toast";
import { parseTimeToSeconds } from "@/lib/utils";
import { ChevronRight, ChevronLeft, User, Activity, Target, Trophy } from "lucide-react";

const STEPS = [
  { id: "basics", label: "About You", icon: User },
  { id: "fitness", label: "Fitness Level", icon: Activity },
  { id: "hyrox", label: "Hyrox Background", icon: Trophy },
  { id: "goal", label: "Your Goal", icon: Target },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    gender: "male",
    age: "",
    weightKg: "",
    heightCm: "",
    fitnessLevel: "intermediate",
    pr5k: "",
    pr10k: "",
    prHalfMara: "",
    squatPrKg: "",
    benchPrKg: "",
    deadliftPrKg: "",
    prevHyroxTime: "",
    prevHyroxCategory: "open",
    targetCategory: "open",
    targetHyroxTime: "",
    targetRaceDate: "",
    raceLocation: "",
  });

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function timeToSec(t: string) {
    if (!t) return undefined;
    return parseTimeToSeconds(t);
  }

  async function handleFinish() {
    setSaving(true);
    try {
      const body = {
        gender: form.gender,
        age: form.age ? parseInt(form.age) : undefined,
        weightKg: form.weightKg ? parseFloat(form.weightKg) : undefined,
        heightCm: form.heightCm ? parseFloat(form.heightCm) : undefined,
        fitnessLevel: form.fitnessLevel,
        pr5kSeconds: timeToSec(form.pr5k),
        pr10kSeconds: timeToSec(form.pr10k),
        prHalfMaraSeconds: timeToSec(form.prHalfMara),
        squatPrKg: form.squatPrKg ? parseFloat(form.squatPrKg) : undefined,
        benchPrKg: form.benchPrKg ? parseFloat(form.benchPrKg) : undefined,
        deadliftPrKg: form.deadliftPrKg ? parseFloat(form.deadliftPrKg) : undefined,
        prevHyroxTimeSeconds: timeToSec(form.prevHyroxTime),
        prevHyroxCategory: form.prevHyroxCategory || undefined,
        targetCategory: form.targetCategory,
        targetHyroxTimeSeconds: timeToSec(form.targetHyroxTime),
        targetRaceDate: form.targetRaceDate ? new Date(form.targetRaceDate).toISOString() : undefined,
        raceLocation: form.raceLocation || undefined,
      };

      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Failed to save profile");

      toast.success("Profile saved! Let's build your plan.");
      router.push("/dashboard");
    } catch {
      toast.error("Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  const SelectBtn = ({ value, current, label, onClick }: { value: string; current: string; label: string; onClick: () => void }) => (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
        current === value
          ? "bg-[#FF4D00] border-[#FF4D00] text-white"
          : "bg-white/5 border-white/15 text-white/70 hover:border-white/30 hover:text-white"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-xl">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={s.id} className="flex items-center gap-2 flex-1">
                <div className={`flex items-center gap-2 ${i <= step ? "opacity-100" : "opacity-30"} transition-opacity`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    i < step ? "bg-[#FF4D00] text-white" : i === step ? "bg-[#FF4D00]/20 border-2 border-[#FF4D00] text-[#FF4D00]" : "bg-white/10 text-white/40"
                  }`}>
                    {i < step ? "✓" : <Icon className="w-4 h-4" />}
                  </div>
                  <span className={`text-xs font-medium hidden sm:block ${i === step ? "text-white" : "text-white/40"}`}>{s.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`flex-1 h-px mx-2 ${i < step ? "bg-[#FF4D00]" : "bg-white/10"}`} />
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-8">
          {/* Step 0: Basics */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black text-white">About You</h2>
                <p className="text-white/50 text-sm mt-1">This helps us calibrate your training loads</p>
              </div>
              <div>
                <label className="text-sm font-medium text-white/80 mb-2 block">Gender</label>
                <div className="flex gap-3">
                  <SelectBtn value="male" current={form.gender} label="Male" onClick={() => set("gender", "male")} />
                  <SelectBtn value="female" current={form.gender} label="Female" onClick={() => set("gender", "female")} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <Input label="Age" id="age" type="number" placeholder="28" value={form.age} onChange={(e) => set("age", e.target.value)} unit="yrs" />
                <Input label="Weight" id="weight" type="number" placeholder="75" value={form.weightKg} onChange={(e) => set("weightKg", e.target.value)} unit="kg" />
                <Input label="Height" id="height" type="number" placeholder="178" value={form.heightCm} onChange={(e) => set("heightCm", e.target.value)} unit="cm" />
              </div>
            </div>
          )}

          {/* Step 1: Fitness */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black text-white">Your Fitness Level</h2>
                <p className="text-white/50 text-sm mt-1">Be honest — we'll tailor the intensity to suit you</p>
              </div>
              <div>
                <label className="text-sm font-medium text-white/80 mb-2 block">General fitness level</label>
                <div className="flex flex-wrap gap-3">
                  {[
                    { v: "beginner", l: "Beginner" },
                    { v: "intermediate", l: "Intermediate" },
                    { v: "advanced", l: "Advanced" },
                    { v: "elite", l: "Elite" },
                  ].map(({ v, l }) => (
                    <SelectBtn key={v} value={v} current={form.fitnessLevel} label={l} onClick={() => set("fitnessLevel", v)} />
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <p className="text-white/70 text-sm font-medium">Running PRs <span className="text-white/40">(format: M:SS or H:MM:SS — leave blank if unknown)</span></p>
                <div className="grid grid-cols-3 gap-4">
                  <Input label="5K" id="5k" placeholder="19:00" value={form.pr5k} onChange={(e) => set("pr5k", e.target.value)} />
                  <Input label="10K" id="10k" placeholder="40:00" value={form.pr10k} onChange={(e) => set("pr10k", e.target.value)} />
                  <Input label="Half Marathon" id="hm" placeholder="1:30:00" value={form.prHalfMara} onChange={(e) => set("prHalfMara", e.target.value)} />
                </div>
              </div>
              <div className="space-y-4">
                <p className="text-white/70 text-sm font-medium">Big 3 Lifting PRs <span className="text-white/40">(kg — leave blank if not applicable)</span></p>
                <div className="grid grid-cols-3 gap-4">
                  <Input label="Squat" id="squat" type="number" placeholder="120" value={form.squatPrKg} onChange={(e) => set("squatPrKg", e.target.value)} unit="kg" />
                  <Input label="Bench" id="bench" type="number" placeholder="100" value={form.benchPrKg} onChange={(e) => set("benchPrKg", e.target.value)} unit="kg" />
                  <Input label="Deadlift" id="dl" type="number" placeholder="140" value={form.deadliftPrKg} onChange={(e) => set("deadliftPrKg", e.target.value)} unit="kg" />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Hyrox background */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black text-white">Hyrox Background</h2>
                <p className="text-white/50 text-sm mt-1">Skip if this is your first race</p>
              </div>
              <div>
                <label className="text-sm font-medium text-white/80 mb-2 block">Previous Hyrox category</label>
                <div className="flex flex-wrap gap-3">
                  {[
                    { v: "none", l: "First race" },
                    { v: "open", l: "Open" },
                    { v: "pro", l: "Pro" },
                    { v: "doubles", l: "Doubles" },
                  ].map(({ v, l }) => (
                    <SelectBtn key={v} value={v} current={form.prevHyroxCategory} label={l} onClick={() => set("prevHyroxCategory", v)} />
                  ))}
                </div>
              </div>
              {form.prevHyroxCategory !== "none" && (
                <Input
                  label="Previous finish time"
                  id="prevTime"
                  placeholder="1:05:30"
                  value={form.prevHyroxTime}
                  onChange={(e) => set("prevHyroxTime", e.target.value)}
                />
              )}
            </div>
          )}

          {/* Step 3: Goal */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black text-white">Your Goal</h2>
                <p className="text-white/50 text-sm mt-1">We'll build your entire plan around this</p>
              </div>
              <div>
                <label className="text-sm font-medium text-white/80 mb-2 block">Target category</label>
                <div className="flex flex-wrap gap-3">
                  {[
                    { v: "open", l: "Open" },
                    { v: "pro", l: "Pro" },
                    { v: "doubles", l: "Doubles" },
                  ].map(({ v, l }) => (
                    <SelectBtn key={v} value={v} current={form.targetCategory} label={l} onClick={() => set("targetCategory", v)} />
                  ))}
                </div>
              </div>
              <Input
                label="Target finish time"
                id="targetTime"
                placeholder="0:59:59"
                value={form.targetHyroxTime}
                onChange={(e) => set("targetHyroxTime", e.target.value)}
              />
              <Input
                label="Race date (optional)"
                id="raceDate"
                type="date"
                value={form.targetRaceDate}
                onChange={(e) => set("targetRaceDate", e.target.value)}
              />
              <Input
                label="Race location (optional)"
                id="raceLocation"
                placeholder="e.g. Jakarta, Singapore, London"
                value={form.raceLocation}
                onChange={(e) => set("raceLocation", e.target.value)}
              />
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <Button
              variant="secondary"
              onClick={() => setStep((s) => s - 1)}
              disabled={step === 0}
              className="flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button onClick={() => setStep((s) => s + 1)} className="flex items-center gap-2">
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button onClick={handleFinish} loading={saving} className="flex items-center gap-2">
                Save & Continue
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
