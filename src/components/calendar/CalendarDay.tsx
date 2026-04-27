"use client";

import { useDroppable } from "@dnd-kit/core";
import { format } from "date-fns";
import { getWorkoutType } from "@/lib/utils";
import WorkoutDraggable from "./WorkoutDraggable";
import { CheckCircle } from "lucide-react";

export type CalendarWorkout = {
  id: string;
  date: string;
  title: string;
  type: string;
  description: string | null;
  estimatedMinutes: number | null;
  completed: boolean;
  order: number;
  exercises: {
    id: string;
    name: string;
    sets: number | null;
    reps: string | null;
    weightKg: number | null;
    distanceM: number | null;
    durationSec: number | null;
    notes: string | null;
    order: number;
  }[];
};

export default function CalendarDay({
  date,
  dateKey,
  workouts,
  isCurrentDay,
  onWorkoutClick,
}: {
  date: Date;
  dateKey: string;
  workouts: CalendarWorkout[];
  isCurrentDay: boolean;
  onWorkoutClick: (w: CalendarWorkout) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dateKey });

  return (
    <div
      ref={setNodeRef}
      className={`min-h-24 border-b border-r border-white/5 p-1.5 transition-colors ${
        isOver ? "bg-[#FF4D00]/10" : isCurrentDay ? "bg-white/4" : ""
      }`}
    >
      <div
        className={`text-xs font-bold mb-1 w-6 h-6 flex items-center justify-center rounded-full ${
          isCurrentDay ? "bg-[#FF4D00] text-white" : "text-white/50"
        }`}
      >
        {format(date, "d")}
      </div>
      <div className="space-y-0.5">
        {workouts.slice(0, 3).map((w) => (
          <WorkoutDraggable key={w.id} workout={w}>
            <WorkoutPill workout={w} onClick={() => onWorkoutClick(w)} />
          </WorkoutDraggable>
        ))}
        {workouts.length > 3 && (
          <div className="text-white/30 text-xs px-1">+{workouts.length - 3} more</div>
        )}
      </div>
    </div>
  );
}

export function WorkoutPill({
  workout,
  onClick,
  isDragging,
}: {
  workout: CalendarWorkout;
  onClick?: () => void;
  isDragging?: boolean;
}) {
  const wType = getWorkoutType(workout.type);
  return (
    <div
      onClick={onClick}
      className={`w-full text-left px-1.5 py-0.5 rounded text-xs font-medium truncate cursor-pointer transition-all flex items-center gap-1 ${
        wType.color
      } bg-opacity-25 text-white hover:bg-opacity-40 ${
        isDragging ? "opacity-80 shadow-xl scale-105 rotate-1" : ""
      } ${workout.completed ? "opacity-60" : ""}`}
    >
      {workout.completed && <CheckCircle className="w-2.5 h-2.5 shrink-0" />}
      <span className="truncate">{workout.title}</span>
    </div>
  );
}
