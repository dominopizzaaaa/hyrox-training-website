"use client";

import { useState } from "react";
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
} from "date-fns";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { getWorkoutType } from "@/lib/utils";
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

export default function CalendarClient({
  plans,
  profile,
}: {
  plans: Plan[];
  profile: Profile;
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [localPlans, setLocalPlans] = useState<Plan[]>(plans);
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generating, setGenerating] = useState(false);

  const activePlan = localPlans[0] ?? null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const startPad = getDay(startOfMonth(currentMonth));

  function getWorkoutsForDay(date: Date): Workout[] {
    if (!activePlan) return [];
    return activePlan.workouts.filter((w) => {
      const d = new Date(w.date);
      return (
        d.getFullYear() === date.getFullYear() &&
        d.getMonth() === date.getMonth() &&
        d.getDate() === date.getDate()
      );
    });
  }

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
          ? {
              ...plan,
              workouts: plan.workouts.map((w) =>
                w.id === workoutId ? { ...w, date: newDate.toISOString() } : w
              ),
            }
          : plan
      )
    );

    try {
      await fetch(`/api/workouts/${workoutId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: newDate.toISOString() }),
      });
      toast.success("Workout moved");
    } catch {
      toast.error("Failed to move workout");
    }
  }

  async function handleToggleComplete(workoutId: string, completed: boolean) {
    setLocalPlans((prev) =>
      prev.map((plan) => ({
        ...plan,
        workouts: plan.workouts.map((w) =>
          w.id === workoutId ? { ...w, completed } : w
        ),
      }))
    );
    if (selectedWorkout?.id === workoutId) {
      setSelectedWorkout((w) => (w ? { ...w, completed } : w));
    }

    await fetch(`/api/workouts/${workoutId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    toast.success(completed ? "Workout complete! 🎉" : "Marked incomplete");
  }

  async function handleGeneratePlan(weeks: number) {
    setGenerating(true);
    setShowGenerateModal(false);
    const toastId = toast.loading("AI is building your personalised plan…");

    try {
      const res = await fetch("/api/plan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weeks }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Generation failed");
      }

      const newPlan = await res.json();
      setLocalPlans([newPlan, ...localPlans]);
      toast.success("Training plan generated! 🚀", { id: toastId });
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : "Failed to generate plan",
        { id: toastId }
      );
    } finally {
      setGenerating(false);
    }
  }

  const completedCount =
    activePlan?.workouts.filter((w) => w.completed).length ?? 0;
  const totalCount = activePlan?.workouts.length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-black text-white">Training Calendar</h1>
          {activePlan && (
            <p className="text-white/50 text-sm mt-1">
              {activePlan.name} · {completedCount}/{totalCount} complete
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          {activePlan && (
            <div className="hidden sm:flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2">
              <div className="bg-white/10 rounded-full h-1.5 w-32">
                <div
                  className="bg-[#FF4D00] h-1.5 rounded-full transition-all"
                  style={{
                    width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%`,
                  }}
                />
              </div>
              <span className="text-white/60 text-xs">
                {totalCount > 0
                  ? Math.round((completedCount / totalCount) * 100)
                  : 0}
                %
              </span>
            </div>
          )}
          <button
            onClick={() => setShowGenerateModal(true)}
            disabled={generating}
            className="flex items-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-semibold px-4 py-2.5 rounded-xl transition-all text-sm disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? "Generating…" : "AI Plan"}
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-5">
        {[
          "long_run",
          "tempo_run",
          "intervals",
          "strength_legs",
          "hyrox_circuit",
          "hyrox_simulation",
          "active_recovery",
          "rest",
        ].map((type) => {
          const wt = getWorkoutType(type);
          return (
            <div key={type} className="flex items-center gap-1.5 text-xs text-white/50">
              <div className={`w-2 h-2 rounded-full ${wt.color}`} />
              {wt.label}
            </div>
          );
        })}
      </div>

      {/* Month nav */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-all"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-bold text-white">
          {format(currentMonth, "MMMM yyyy")}
        </h2>
        <button
          onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-all"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Calendar grid */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="bg-white/3 border border-white/10 rounded-2xl overflow-hidden">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-white/10">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div
                key={d}
                className="text-center text-white/40 text-xs font-medium py-3"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7">
            {Array.from({ length: startPad }).map((_, i) => (
              <div
                key={`pad-${i}`}
                className="min-h-24 border-b border-r border-white/5 bg-white/1"
              />
            ))}

            {days.map((day) => {
              const dateKey = format(day, "yyyy-MM-dd");
              const dayWorkouts = getWorkoutsForDay(day);
              return (
                <CalendarDay
                  key={dateKey}
                  date={day}
                  dateKey={dateKey}
                  workouts={dayWorkouts}
                  isCurrentDay={isToday(day)}
                  onWorkoutClick={setSelectedWorkout}
                />
              );
            })}
          </div>
        </div>

        <DragOverlay>
          {activeWorkout && <WorkoutPill workout={activeWorkout} isDragging />}
        </DragOverlay>
      </DndContext>

      {/* Empty state */}
      {!activePlan && (
        <div className="mt-8 text-center py-16 bg-white/3 border border-white/10 rounded-2xl">
          <Sparkles className="w-16 h-16 text-[#FF4D00] mx-auto mb-4 opacity-60" />
          <h3 className="text-white text-xl font-bold mb-2">
            No training plan yet
          </h3>
          <p className="text-white/40 mb-6 max-w-sm mx-auto text-sm">
            Generate a personalised AI training plan based on your profile and
            race goal
          </p>
          <button
            onClick={() => setShowGenerateModal(true)}
            className="inline-flex items-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-bold px-8 py-4 rounded-2xl transition-all"
          >
            <Sparkles className="w-5 h-5" />
            Generate AI Plan
          </button>
        </div>
      )}

      {selectedWorkout && (
        <WorkoutDetailModal
          workout={selectedWorkout}
          onClose={() => setSelectedWorkout(null)}
          onToggleComplete={handleToggleComplete}
        />
      )}

      {showGenerateModal && (
        <GeneratePlanModal
          profile={profile}
          onGenerate={handleGeneratePlan}
          onClose={() => setShowGenerateModal(false)}
        />
      )}
    </div>
  );
}
