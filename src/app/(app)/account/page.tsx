"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { parseTimeToSeconds, formatTime } from "@/lib/utils";
import { HYROX_EVENTS } from "@/lib/hyroxEvents";
import { format, differenceInDays } from "date-fns";
import {
  User, Activity, Trophy, Target, ChevronRight, ChevronLeft,
  Save, CheckCircle2, Star, Edit3, Clock, Dumbbell, Ruler,
} from "lucide-react";

type Profile = {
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
  targetRaceDate: string | null;
  raceLocation: string | null;
};

type SavedEvent = { eventId: string; going: boolean };

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "prs", label: "Personal Bests", icon: Trophy },
  { id: "races", label: "My Races", icon: Target },
];

function secToTime(s: number | null) {
  if (!s) return "";
  return formatTime(s);
}

export default function AccountPage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState("profile");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savedEvents, setSavedEvents] = useState<SavedEvent[]>([]);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // Editable form state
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

  useEffect(() => {
    Promise.all([
      fetch("/api/profile").then((r) => r.json()),
      fetch("/api/events").then((r) => r.json()),
    ]).then(([profileData, eventsData]) => {
      if (profileData && !profileData.error) {
        setProfile(profileData);
        setForm({
          gender: profileData.gender ?? "male",
          age: profileData.age?.toString() ?? "",
          weightKg: profileData.weightKg?.toString() ?? "",
          heightCm: profileData.heightCm?.toString() ?? "",
          fitnessLevel: profileData.fitnessLevel ?? "intermediate",
          pr5k: secToTime(profileData.pr5kSeconds),
          pr10k: secToTime(profileData.pr10kSeconds),
          prHalfMara: secToTime(profileData.prHalfMaraSeconds),
          squatPrKg: profileData.squatPrKg?.toString() ?? "",
          benchPrKg: profileData.benchPrKg?.toString() ?? "",
          deadliftPrKg: profileData.deadliftPrKg?.toString() ?? "",
          prevHyroxTime: secToTime(profileData.prevHyroxTimeSeconds),
          prevHyroxCategory: profileData.prevHyroxCategory ?? "open",
          targetCategory: profileData.targetCategory ?? "open",
          targetHyroxTime: secToTime(profileData.targetHyroxTimeSeconds),
          targetRaceDate: profileData.targetRaceDate?.slice(0, 10) ?? "",
          raceLocation: profileData.raceLocation ?? "",
        });
      }
      if (Array.isArray(eventsData)) setSavedEvents(eventsData);
    });
  }, []);

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const body = {
        gender: form.gender,
        age: form.age ? parseInt(form.age) : undefined,
        weightKg: form.weightKg ? parseFloat(form.weightKg) : undefined,
        heightCm: form.heightCm ? parseFloat(form.heightCm) : undefined,
        fitnessLevel: form.fitnessLevel,
        pr5kSeconds: form.pr5k ? parseTimeToSeconds(form.pr5k) : undefined,
        pr10kSeconds: form.pr10k ? parseTimeToSeconds(form.pr10k) : undefined,
        prHalfMaraSeconds: form.prHalfMara ? parseTimeToSeconds(form.prHalfMara) : undefined,
        squatPrKg: form.squatPrKg ? parseFloat(form.squatPrKg) : undefined,
        benchPrKg: form.benchPrKg ? parseFloat(form.benchPrKg) : undefined,
        deadliftPrKg: form.deadliftPrKg ? parseFloat(form.deadliftPrKg) : undefined,
        prevHyroxTimeSeconds: form.prevHyroxTime ? parseTimeToSeconds(form.prevHyroxTime) : undefined,
        prevHyroxCategory: form.prevHyroxCategory || undefined,
        targetCategory: form.targetCategory,
        targetHyroxTimeSeconds: form.targetHyroxTime ? parseTimeToSeconds(form.targetHyroxTime) : undefined,
        targetRaceDate: form.targetRaceDate ? new Date(form.targetRaceDate).toISOString() : undefined,
        raceLocation: form.raceLocation || undefined,
      };
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setProfile(updated);
      setEditMode(false);
      toast.success("Profile updated!");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  const goingEvents = savedEvents
    .filter((e) => e.going)
    .map((e) => HYROX_EVENTS.find((ev) => ev.id === e.eventId))
    .filter(Boolean);

  const savedOnly = savedEvents
    .filter((e) => !e.going)
    .map((e) => HYROX_EVENTS.find((ev) => ev.id === e.eventId))
    .filter(Boolean);

  const SelectBtn = ({ value, current, label, onClick }: { value: string; current: string; label: string; onClick: () => void }) => (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
        current === value
          ? "bg-[#FF4D00] border-[#FF4D00] text-white"
          : "bg-white/5 border-white/15 text-white/60 hover:border-white/30 hover:text-white"
      }`}
    >
      {label}
    </button>
  );

  const Field = ({ label, value, unit }: { label: string; value: string | null | undefined; unit?: string }) => (
    <div className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
      <span className="text-white/50 text-sm">{label}</span>
      <span className="text-white font-semibold text-sm">{value || "—"}{unit && value ? ` ${unit}` : ""}</span>
    </div>
  );

  const EditInput = ({
    label, id, value, onChange, placeholder, type = "text", unit,
  }: {
    label: string; id: string; value: string; onChange: (v: string) => void;
    placeholder?: string; type?: string; unit?: string;
  }) => (
    <div>
      <label className="text-white/60 text-xs font-medium mb-1.5 block">{label}</label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-white/8 border border-white/15 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF4D00]/60 placeholder:text-white/25 [color-scheme:dark]"
        />
        {unit && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 text-xs">{unit}</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-black text-white">My Account</h1>
          <p className="text-white/40 text-sm mt-0.5">{session?.user?.email}</p>
        </div>
        {tab !== "races" && (
          editMode ? (
            <div className="flex gap-2">
              <button
                onClick={() => setEditMode(false)}
                className="px-4 py-2 rounded-xl border border-white/15 text-white/60 text-sm hover:text-white hover:border-white/30 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-semibold rounded-xl text-sm transition-all disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setEditMode(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/8 border border-white/15 hover:border-white/30 text-white/70 hover:text-white font-medium rounded-xl text-sm transition-all"
            >
              <Edit3 className="w-4 h-4" />
              Edit
            </button>
          )
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-white/5 border border-white/10 rounded-xl p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => { setTab(id); setEditMode(false); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
              tab === id ? "bg-[#FF4D00] text-white" : "text-white/50 hover:text-white"
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* ── PROFILE TAB ── */}
      {tab === "profile" && (
        <div className="space-y-4">
          {/* Basic info card */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-[#FF4D00]" />
              <h2 className="text-white font-bold text-sm">Basic Info</h2>
            </div>
            {editMode ? (
              <div className="space-y-4">
                <div>
                  <p className="text-white/60 text-xs font-medium mb-2">Gender</p>
                  <div className="flex gap-2">
                    <SelectBtn value="male" current={form.gender} label="Male" onClick={() => set("gender", "male")} />
                    <SelectBtn value="female" current={form.gender} label="Female" onClick={() => set("gender", "female")} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <EditInput label="Age" id="age" type="number" placeholder="28" value={form.age} onChange={(v) => set("age", v)} unit="yrs" />
                  <EditInput label="Weight" id="weight" type="number" placeholder="75" value={form.weightKg} onChange={(v) => set("weightKg", v)} unit="kg" />
                  <EditInput label="Height" id="height" type="number" placeholder="178" value={form.heightCm} onChange={(v) => set("heightCm", v)} unit="cm" />
                </div>
                <div>
                  <p className="text-white/60 text-xs font-medium mb-2">Fitness Level</p>
                  <div className="flex flex-wrap gap-2">
                    {["beginner", "intermediate", "advanced", "elite"].map((v) => (
                      <SelectBtn key={v} value={v} current={form.fitnessLevel} label={v.charAt(0).toUpperCase() + v.slice(1)} onClick={() => set("fitnessLevel", v)} />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <Field label="Gender" value={profile?.gender ? profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1) : null} />
                <Field label="Age" value={profile?.age?.toString()} unit="yrs" />
                <Field label="Weight" value={profile?.weightKg?.toString()} unit="kg" />
                <Field label="Height" value={profile?.heightCm?.toString()} unit="cm" />
                <Field label="Fitness Level" value={profile?.fitnessLevel ? profile.fitnessLevel.charAt(0).toUpperCase() + profile.fitnessLevel.slice(1) : null} />
              </div>
            )}
          </div>

          {/* Goal card */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Target className="w-4 h-4 text-[#FF4D00]" />
              <h2 className="text-white font-bold text-sm">Race Goal</h2>
            </div>
            {editMode ? (
              <div className="space-y-4">
                <div>
                  <p className="text-white/60 text-xs font-medium mb-2">Target Category</p>
                  <div className="flex gap-2">
                    {["open", "pro", "doubles"].map((v) => (
                      <SelectBtn key={v} value={v} current={form.targetCategory} label={v.charAt(0).toUpperCase() + v.slice(1)} onClick={() => set("targetCategory", v)} />
                    ))}
                  </div>
                </div>
                <EditInput label="Target Finish Time" id="targetTime" placeholder="0:59:59" value={form.targetHyroxTime} onChange={(v) => set("targetHyroxTime", v)} />
                <EditInput label="Race Date" id="raceDate" type="date" value={form.targetRaceDate} onChange={(v) => set("targetRaceDate", v)} />
                <EditInput label="Race Location" id="raceLocation" placeholder="e.g. London, Singapore" value={form.raceLocation} onChange={(v) => set("raceLocation", v)} />
              </div>
            ) : (
              <div>
                <Field label="Category" value={profile?.targetCategory ? profile.targetCategory.charAt(0).toUpperCase() + profile.targetCategory.slice(1) : null} />
                <Field label="Target Time" value={profile?.targetHyroxTimeSeconds ? formatTime(profile.targetHyroxTimeSeconds) : null} />
                <Field label="Race Date" value={profile?.targetRaceDate ? format(new Date(profile.targetRaceDate), "d MMM yyyy") : null} />
                <Field label="Location" value={profile?.raceLocation} />
                {profile?.targetRaceDate && (
                  <div className="mt-3 bg-[#FF4D00]/10 border border-[#FF4D00]/20 rounded-xl px-4 py-3 flex items-center justify-between">
                    <span className="text-white/50 text-xs">Days to race</span>
                    <span className="text-[#FF4D00] font-black text-xl">
                      {Math.max(0, differenceInDays(new Date(profile.targetRaceDate), new Date()))}d
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── PRs TAB ── */}
      {tab === "prs" && (
        <div className="space-y-4">
          {/* Running PRs */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-blue-400" />
              <h2 className="text-white font-bold text-sm">Running PRs</h2>
            </div>
            {editMode ? (
              <div className="grid grid-cols-3 gap-3">
                <EditInput label="5K" id="5k" placeholder="19:00" value={form.pr5k} onChange={(v) => set("pr5k", v)} />
                <EditInput label="10K" id="10k" placeholder="40:00" value={form.pr10k} onChange={(v) => set("pr10k", v)} />
                <EditInput label="Half Marathon" id="hm" placeholder="1:30:00" value={form.prHalfMara} onChange={(v) => set("prHalfMara", v)} />
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "5K", value: profile?.pr5kSeconds ? formatTime(profile.pr5kSeconds) : null },
                  { label: "10K", value: profile?.pr10kSeconds ? formatTime(profile.pr10kSeconds) : null },
                  { label: "Half Marathon", value: profile?.prHalfMaraSeconds ? formatTime(profile.prHalfMaraSeconds) : null },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white/5 border border-white/8 rounded-xl p-4 text-center">
                    <div className="text-[#FF4D00] font-black text-xl mb-0.5">{value ?? "—"}</div>
                    <div className="text-white/40 text-xs">{label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Strength PRs */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Dumbbell className="w-4 h-4 text-purple-400" />
              <h2 className="text-white font-bold text-sm">Strength PRs</h2>
            </div>
            {editMode ? (
              <div className="grid grid-cols-3 gap-3">
                <EditInput label="Squat" id="squat" type="number" placeholder="120" value={form.squatPrKg} onChange={(v) => set("squatPrKg", v)} unit="kg" />
                <EditInput label="Bench" id="bench" type="number" placeholder="100" value={form.benchPrKg} onChange={(v) => set("benchPrKg", v)} unit="kg" />
                <EditInput label="Deadlift" id="dl" type="number" placeholder="140" value={form.deadliftPrKg} onChange={(v) => set("deadliftPrKg", v)} unit="kg" />
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Squat", value: profile?.squatPrKg },
                  { label: "Bench", value: profile?.benchPrKg },
                  { label: "Deadlift", value: profile?.deadliftPrKg },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white/5 border border-white/8 rounded-xl p-4 text-center">
                    <div className="text-[#FF4D00] font-black text-xl mb-0.5">{value ? `${value}kg` : "—"}</div>
                    <div className="text-white/40 text-xs">{label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hyrox PRs */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="w-4 h-4 text-yellow-400" />
              <h2 className="text-white font-bold text-sm">Hyrox PR</h2>
            </div>
            {editMode ? (
              <div className="space-y-3">
                <div>
                  <p className="text-white/60 text-xs font-medium mb-2">Category completed</p>
                  <div className="flex gap-2">
                    {["none", "open", "pro", "doubles"].map((v) => (
                      <SelectBtn key={v} value={v} current={form.prevHyroxCategory} label={v === "none" ? "First race" : v.charAt(0).toUpperCase() + v.slice(1)} onClick={() => set("prevHyroxCategory", v)} />
                    ))}
                  </div>
                </div>
                {form.prevHyroxCategory !== "none" && (
                  <EditInput label="Finish Time" id="prevTime" placeholder="1:05:30" value={form.prevHyroxTime} onChange={(v) => set("prevHyroxTime", v)} />
                )}
              </div>
            ) : (
              <div>
                {profile?.prevHyroxTimeSeconds ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[#FF4D00] font-black text-3xl">{formatTime(profile.prevHyroxTimeSeconds)}</div>
                      <div className="text-white/40 text-xs mt-0.5 capitalize">{profile.prevHyroxCategory ?? "Open"} division</div>
                    </div>
                    <Trophy className="w-10 h-10 text-yellow-400/30" />
                  </div>
                ) : (
                  <p className="text-white/30 text-sm">No previous Hyrox recorded</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── RACES TAB ── */}
      {tab === "races" && (
        <div className="space-y-4">
          {/* Going */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
              <h2 className="text-white font-bold text-sm">Registered Races</h2>
              {goingEvents.length > 0 && (
                <span className="ml-auto bg-green-500/20 text-green-400 text-xs font-bold px-2 py-0.5 rounded-full">{goingEvents.length}</span>
              )}
            </div>
            {goingEvents.length === 0 ? (
              <p className="text-white/30 text-sm">No races registered yet. Go to Events and click &quot;I&apos;m going&quot;.</p>
            ) : (
              <div className="space-y-3">
                {goingEvents.map((ev) => {
                  if (!ev) return null;
                  const days = differenceInDays(new Date(ev.startDate), new Date());
                  return (
                    <div key={ev.id} className="flex items-center gap-4 bg-green-500/8 border border-green-500/20 rounded-xl p-4">
                      <img src={ev.img} alt={ev.city} className="w-14 h-14 rounded-lg object-cover opacity-80" />
                      <div className="flex-1 min-w-0">
                        <div className="text-white font-bold text-sm truncate">{ev.name}</div>
                        <div className="text-white/40 text-xs mt-0.5">{ev.venue}</div>
                        <div className="text-white/40 text-xs">{format(new Date(ev.startDate), "d MMM yyyy")}</div>
                      </div>
                      <div className="text-right shrink-0">
                        {days > 0 ? (
                          <>
                            <div className="text-green-400 font-black text-xl">{days}</div>
                            <div className="text-green-400/50 text-xs">days away</div>
                          </>
                        ) : (
                          <span className="text-white/30 text-xs">Past</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Saved / watching */}
          {savedOnly.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-4 h-4 text-[#FF4D00]" />
                <h2 className="text-white font-bold text-sm">Saved Events</h2>
                <span className="ml-auto bg-[#FF4D00]/20 text-[#FF4D00] text-xs font-bold px-2 py-0.5 rounded-full">{savedOnly.length}</span>
              </div>
              <div className="space-y-2">
                {savedOnly.map((ev) => {
                  if (!ev) return null;
                  return (
                    <div key={ev.id} className="flex items-center gap-3 bg-white/3 border border-white/8 rounded-xl px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-white text-sm font-semibold truncate">{ev.name}</div>
                        <div className="text-white/30 text-xs">{format(new Date(ev.startDate), "d MMM yyyy")} · {ev.city}</div>
                      </div>
                      <Star className="w-4 h-4 text-[#FF4D00]/60 shrink-0" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
