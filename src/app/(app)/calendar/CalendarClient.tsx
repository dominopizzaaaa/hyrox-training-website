"use client";

import { useState, useRef, useEffect } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isToday,
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
  isSameDay,
  addDays,
} from "date-fns";
import { ChevronLeft, ChevronRight, Sparkles, Plus, X, Check, Trash2, LayoutGrid, CalendarDays } from "lucide-react";
import { getWorkoutType, WORKOUT_TYPES } from "@/lib/utils";
import toast from "react-hot-toast";
import WorkoutDetailModal from "@/components/calendar/WorkoutDetailModal";
import GeneratePlanModal from "@/components/calendar/GeneratePlanModal";
import CalendarDay, { WorkoutPill, CalendarWorkout } from "@/components/calendar/CalendarDay";

type Workout = CalendarWorkout;

type Plan = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  workouts: Workout[];
};

type Profile = {
  gender: string | null;
  targetHyroxTimeSeconds: number | null;
  targetCategory: string | null;
  targetRaceDate: string | null;
  fitnessLevel: string | null;
} | null;

type NewWorkoutDraft = {
  date: string;
  title: string;
  type: string;
  estimatedMinutes: number;
};

export default function CalendarClient({ plans, profile }: { plans: Plan[]; profile: Profile }) {
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [localPlans, setLocalPlans] = useState<Plan[]>(plans);
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genStatus, setGenStatus] = useState("");
  const [genSaved, setGenSaved] = useState(0);
  const [genTotal, setGenTotal] = useState(0);
  const [thinkingText, setThinkingText] = useState("");
  const thinkingRef = useRef<HTMLDivElement>(null);

  // Quick-add state
  const [addingOnDate, setAddingOnDate] = useState<string | null>(null);
  const [draft, setDraft] = useState<NewWorkoutDraft>({ date: "", title: "", type: "hyrox_circuit", estimatedMinutes: 60 });
  const addFormRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (thinkingRef.current) {
      thinkingRef.current.scrollTop = thinkingRef.current.scrollHeight;
    }
  }, [thinkingText]);

  // Close add-form on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (addFormRef.current && !addFormRef.current.contains(e.target as Node)) {
        setAddingOnDate(null);
      }
    }
    if (addingOnDate) document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [addingOnDate]);

  const activePlan = localPlans[0] ?? null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  // ── Date navigation ──
  function prevPeriod() {
    setCurrentDate((d) => viewMode === "month" ? subMonths(d, 1) : subWeeks(d, 1));
  }
  function nextPeriod() {
    setCurrentDate((d) => viewMode === "month" ? addMonths(d, 1) : addWeeks(d, 1));
  }

  // ── Calendar grid days ──
  const monthDays = eachDayOfInterval({ start: startOfMonth(currentDate), end: endOfMonth(currentDate) });
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  function getWorkoutsForDay(date: Date): Workout[] {
    if (!activePlan) return [];
    const key = format(date, "yyyy-MM-dd");
    return activePlan.workouts.filter((w) => {
      const dateStr = typeof w.date === "string" ? w.date.slice(0, 10) : format(new Date(w.date), "yyyy-MM-dd");
      return dateStr === key;
    });
  }

  // ── Drag and drop ──
  function handleDragStart(event: DragStartEvent) {
    const workout = activePlan?.workouts.find((w) => w.id === event.active.id);
    setActiveWorkout(workout ?? null);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveWorkout(null);
    const { active, over } = event;
    if (!over || !activePlan) return;
    const workoutId = active.id as string;
    const newDateStr = over.id as string;
    if (!newDateStr.match(/^\d{4}-\d{2}-\d{2}$/)) return;
    const newDate = new Date(newDateStr + "T12:00:00");
    setLocalPlans((prev) =>
      prev.map((plan) =>
        plan.id === activePlan.id
          ? { ...plan, workouts: plan.workouts.map((w) => w.id === workoutId ? { ...w, date: newDate.toISOString() } : w) }
          : plan
      )
    );
    try {
      await fetch(`/api/workouts/${workoutId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: newDate.toISOString() }),
      });
      toast.success("Moved");
    } catch {
      toast.error("Failed to move");
    }
  }

  // ── Toggle complete ──
  async function handleToggleComplete(workoutId: string, completed: boolean) {
    setLocalPlans((prev) =>
      prev.map((plan) => ({ ...plan, workouts: plan.workouts.map((w) => w.id === workoutId ? { ...w, completed } : w) }))
    );
    if (selectedWorkout?.id === workoutId) setSelectedWorkout((w) => w ? { ...w, completed } : w);
    await fetch(`/api/workouts/${workoutId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    toast.success(completed ? "Workout complete! 🎉" : "Marked incomplete");
  }

  // ── Delete workout ──
  async function handleDelete(workoutId: string) {
    setLocalPlans((prev) =>
      prev.map((plan) => ({ ...plan, workouts: plan.workouts.filter((w) => w.id !== workoutId) }))
    );
    setSelectedWorkout(null);
    try {
      await fetch(`/api/workouts/${workoutId}`, { method: "DELETE" });
      toast.success("Workout deleted");
    } catch {
      toast.error("Failed to delete");
    }
  }

  // ── Quick-add ──
  function openAdd(dateKey: string) {
    setAddingOnDate(dateKey);
    setDraft({ date: dateKey, title: "", type: "hyrox_circuit", estimatedMinutes: 60 });
  }

  async function handleAddWorkout() {
    if (!draft.title.trim()) return;
    const tempId = `temp-${Date.now()}`;
    const optimistic: Workout = {
      id: tempId,
      date: draft.date + "T12:00:00.000Z",
      title: draft.title,
      type: draft.type,
      description: null,
      estimatedMinutes: draft.estimatedMinutes,
      completed: false,
      order: 0,
      exercises: [],
    };

    if (activePlan) {
      setLocalPlans((prev) =>
        prev.map((p) => p.id === activePlan.id ? { ...p, workouts: [...p.workouts, optimistic] } : p)
      );
    }
    setAddingOnDate(null);

    try {
      const res = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: activePlan?.id,
          date: draft.date + "T12:00:00.000Z",
          title: draft.title,
          type: draft.type,
          estimatedMinutes: draft.estimatedMinutes,
        }),
      });
      if (!res.ok) throw new Error();
      const created: Workout = await res.json();
      // Replace temp with real
      setLocalPlans((prev) =>
        prev.map((p) => ({
          ...p,
          workouts: p.workouts.map((w) => w.id === tempId ? { ...created, exercises: created.exercises ?? [] } : w),
        }))
      );
    } catch {
      setLocalPlans((prev) =>
        prev.map((p) => ({ ...p, workouts: p.workouts.filter((w) => w.id !== tempId) }))
      );
      toast.error("Failed to add workout");
    }
  }

  // ── Generate plan ──
  async function handleGeneratePlan(startDate: string, raceDate: string) {
    const start = new Date(startDate);
    const end = new Date(raceDate);
    const days = Math.max(7, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    const weeks = Math.round(days / 7);

    setGenerating(true);
    setShowGenerateModal(false);
    setGenStatus("Connecting to Claude AI…");
    setGenSaved(0);
    setGenTotal(days);
    setThinkingText("");

    const stubPlanId = `generating-${Date.now()}`;
    const stubPlan: Plan = { id: stubPlanId, name: `Generating ${weeks}-Week Plan…`, startDate: new Date().toISOString(), endDate: new Date().toISOString(), workouts: [] };
    setLocalPlans([stubPlan, ...localPlans]);

    try {
      const res = await fetch("/api/plan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startDate, raceDate }),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Generation failed");

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buffer = "";
      let finalPlan: Plan | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += dec.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.type === "thinking") {
              setThinkingText((t) => (t + event.text).slice(-2000));
            } else if (event.type === "status") {
              setGenStatus(event.message);
            } else if (event.type === "progress") {
              setGenStatus(event.message);
            } else if (event.type === "workouts") {
              setGenSaved(event.saved);
              setLocalPlans((prev) =>
                prev.map((p) => p.id === stubPlanId ? { ...p, workouts: [...p.workouts, ...event.workouts] } : p)
              );
              if (event.workouts.length > 0 && event.saved <= 7) {
                setCurrentDate(new Date(event.workouts[0].date));
              }
            } else if (event.type === "done") {
              finalPlan = event.plan;
            } else if (event.type === "error") {
              throw new Error(event.message);
            }
          } catch { /* skip malformed SSE */ }
        }
      }

      if (finalPlan) {
        setLocalPlans((prev) => prev.map((p) => (p.id === stubPlanId ? finalPlan! : p)));
        toast.success("Training plan ready! 🚀");
      }
    } catch (e: unknown) {
      setLocalPlans((prev) => prev.filter((p) => p.id !== stubPlanId));
      toast.error(e instanceof Error ? e.message : "Failed to generate plan");
    } finally {
      setGenerating(false);
      setGenStatus("");
      setGenSaved(0);
      setGenTotal(0);
      setThinkingText("");
    }
  }

  const completedCount = activePlan?.workouts.filter((w) => w.completed).length ?? 0;
  const totalCount = activePlan?.workouts.length ?? 0;
  const startPad = getDay(startOfMonth(currentDate));

  // ── Quick-add popover ──
  function AddWorkoutPopover({ dateKey }: { dateKey: string }) {
    if (addingOnDate !== dateKey) return null;
    return (
      <div
        ref={addFormRef}
        className="absolute z-30 top-8 left-0 w-64 bg-[#13131f] border border-white/20 rounded-xl shadow-2xl p-3"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          placeholder="Add title…"
          value={draft.title}
          onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          onKeyDown={(e) => { if (e.key === "Enter") handleAddWorkout(); if (e.key === "Escape") setAddingOnDate(null); }}
          className="w-full bg-transparent border-b border-white/20 text-white text-sm pb-1.5 mb-2 focus:outline-none focus:border-[#FF4D00] placeholder:text-white/30"
        />
        <select
          value={draft.type}
          onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value }))}
          className="w-full bg-white/8 border border-white/15 rounded-lg px-2 py-1.5 text-white text-xs mb-2 focus:outline-none [color-scheme:dark]"
        >
          {WORKOUT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
          ))}
        </select>
        <div className="flex gap-1.5">
          <input
            type="number"
            value={draft.estimatedMinutes}
            onChange={(e) => setDraft((d) => ({ ...d, estimatedMinutes: parseInt(e.target.value) || 60 }))}
            className="w-20 bg-white/8 border border-white/15 rounded-lg px-2 py-1.5 text-white text-xs focus:outline-none [color-scheme:dark]"
          />
          <span className="text-white/30 text-xs self-center">min</span>
          <div className="flex-1" />
          <button onClick={() => setAddingOnDate(null)} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10"><X className="w-3.5 h-3.5" /></button>
          <button onClick={handleAddWorkout} className="p-1.5 rounded-lg bg-[#FF4D00] text-white hover:bg-[#e64400]"><Check className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    );
  }

  // ── Day cell renderer ──
  function DayCell({ day, isWeekView = false }: { day: Date; isWeekView?: boolean }) {
    const dateKey = format(day, "yyyy-MM-dd");
    const dayWorkouts = getWorkoutsForDay(day);
    const isCurrentDay = isToday(day);
    const { setNodeRef, isOver } = { setNodeRef: undefined as unknown as (el: HTMLElement | null) => void, isOver: false };

    return (
      <CalendarDay
        date={day}
        dateKey={dateKey}
        workouts={dayWorkouts}
        isCurrentDay={isCurrentDay}
        onWorkoutClick={setSelectedWorkout}
        onAddClick={() => openAdd(dateKey)}
        onDelete={handleDelete}
        isWeekView={isWeekView}
        addPopover={<AddWorkoutPopover dateKey={dateKey} />}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-black text-white">Training Calendar</h1>
          {activePlan && totalCount > 0 && (
            <div className="hidden sm:flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
              <div className="bg-white/10 rounded-full h-1 w-24">
                <div className="bg-[#FF4D00] h-1 rounded-full transition-all" style={{ width: `${(completedCount / totalCount) * 100}%` }} />
              </div>
              <span className="text-white/50 text-xs">{completedCount}/{totalCount}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-white/5 border border-white/10 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode("month")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === "month" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"}`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />Month
            </button>
            <button
              onClick={() => setViewMode("week")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === "week" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"}`}
            >
              <CalendarDays className="w-3.5 h-3.5" />Week
            </button>
          </div>

          <button
            onClick={() => setShowGenerateModal(true)}
            disabled={generating}
            className="flex items-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-semibold px-4 py-2 rounded-lg transition-all text-sm disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? "Generating…" : "AI Plan"}
          </button>
        </div>
      </div>

      {/* Nav bar */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={prevPeriod} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <h2 className="text-lg font-bold text-white">
            {viewMode === "month"
              ? format(currentDate, "MMMM yyyy")
              : `${format(weekStart, "d MMM")} – ${format(endOfWeek(currentDate, { weekStartsOn: 0 }), "d MMM yyyy")}`}
          </h2>
        </div>
        <button onClick={nextPeriod} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Calendar grid */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="bg-white/3 border border-white/10 rounded-2xl overflow-hidden">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-white/10 bg-white/2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
              <div key={d} className={`text-center text-white/40 text-xs font-medium py-2.5 ${viewMode === "week" && isSameDay(weekDays[i], new Date()) ? "text-[#FF4D00] font-bold" : ""}`}>
                {viewMode === "week" ? (
                  <div>
                    <div>{d}</div>
                    <div className={`text-lg font-black mt-0.5 ${isSameDay(weekDays[i], new Date()) ? "text-[#FF4D00]" : "text-white"}`}>
                      {format(weekDays[i], "d")}
                    </div>
                  </div>
                ) : d}
              </div>
            ))}
          </div>

          {viewMode === "month" && (
            <div className="grid grid-cols-7">
              {Array.from({ length: startPad }).map((_, i) => (
                <div key={`pad-${i}`} className="min-h-28 border-b border-r border-white/5 bg-white/1" />
              ))}
              {monthDays.map((day) => (
                <DayCell key={format(day, "yyyy-MM-dd")} day={day} />
              ))}
            </div>
          )}

          {viewMode === "week" && (
            <div className="grid grid-cols-7 min-h-[500px]">
              {weekDays.map((day) => (
                <DayCell key={format(day, "yyyy-MM-dd")} day={day} isWeekView />
              ))}
            </div>
          )}
        </div>

        <DragOverlay>
          {activeWorkout && <WorkoutPill workout={activeWorkout} isDragging />}
        </DragOverlay>
      </DndContext>

      {/* Empty state */}
      {!activePlan && !generating && (
        <div className="mt-8 text-center py-16 bg-white/3 border border-white/10 rounded-2xl">
          <Sparkles className="w-14 h-14 text-[#FF4D00] mx-auto mb-4 opacity-60" />
          <h3 className="text-white text-xl font-bold mb-2">No training plan yet</h3>
          <p className="text-white/40 mb-6 max-w-sm mx-auto text-sm">Generate a personalised AI plan or click any day to add a workout manually</p>
          <button onClick={() => setShowGenerateModal(true)} className="inline-flex items-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-bold px-8 py-3.5 rounded-xl transition-all">
            <Sparkles className="w-5 h-5" />Generate AI Plan
          </button>
        </div>
      )}

      {/* AI generation panel */}
      {generating && (
        <div className="mt-4 bg-[#0d0d1a] border border-[#FF4D00]/30 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/8 bg-[#FF4D00]/8">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-[#FF4D00] animate-pulse" />
              <span className="text-[#FF4D00] font-semibold text-sm">{genStatus || "Generating…"}</span>
            </div>
            {genTotal > 0 && <span className="text-white/40 text-xs tabular-nums">{genSaved}/{genTotal} saved</span>}
          </div>
          <div ref={thinkingRef} className="px-5 py-4 font-mono text-xs text-green-400/80 leading-relaxed h-40 overflow-y-auto whitespace-pre-wrap break-all">
            {thinkingText || <span className="text-white/20 italic">Waiting for Claude…</span>}
            {thinkingText && <span className="inline-block w-1.5 h-3.5 bg-green-400 ml-0.5 align-middle animate-pulse" />}
          </div>
          {genTotal > 0 && (
            <div className="px-5 pb-4">
              <div className="flex justify-between text-xs text-white/30 mb-1.5">
                <span>{genSaved} sessions on calendar</span>
                <span>{Math.round((genSaved / genTotal) * 100)}%</span>
              </div>
              <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                <div className="h-full bg-[#FF4D00] rounded-full transition-all duration-500" style={{ width: `${Math.max(2, (genSaved / genTotal) * 100)}%` }} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Workout detail modal */}
      {selectedWorkout && (
        <WorkoutDetailModal
          workout={selectedWorkout}
          onClose={() => setSelectedWorkout(null)}
          onToggleComplete={handleToggleComplete}
          onDelete={handleDelete}
        />
      )}

      {showGenerateModal && (
        <GeneratePlanModal
          profile={profile}
          onGenerate={(startDate: string, raceDate: string) => handleGeneratePlan(startDate, raceDate)}
          onClose={() => setShowGenerateModal(false)}
        />
      )}
    </div>
  );
}
