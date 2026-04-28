"use client";

import { useDroppable } from "@dnd-kit/core";
import { format } from "date-fns";
import { getWorkoutType } from "@/lib/utils";
import WorkoutDraggable from "./WorkoutDraggable";
import { CheckCircle, Plus, Trash2 } from "lucide-react";
import { ReactNode, useState } from "react";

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
  onAddClick,
  onDelete,
  isWeekView = false,
  addPopover,
}: {
  date: Date;
  dateKey: string;
  workouts: CalendarWorkout[];
  isCurrentDay: boolean;
  onWorkoutClick: (w: CalendarWorkout) => void;
  onAddClick: () => void;
  onDelete: (id: string) => void;
  isWeekView?: boolean;
  addPopover?: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dateKey });
  const [hovered, setHovered] = useState(false);

  return (
    <div
      ref={setNodeRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative border-b border-r border-white/5 p-1.5 transition-colors group ${
        isWeekView ? "min-h-115" : "min-h-28"
      } ${isOver ? "bg-[#FF4D00]/10" : isCurrentDay ? "bg-white/4" : "hover:bg-white/2"}`}
    >
      {/* Date number + add button */}
      <div className="flex items-center justify-between mb-1">
        <div
          className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
            isCurrentDay ? "bg-[#FF4D00] text-white" : "text-white/50"
          } ${isWeekView ? "hidden" : ""}`}
        >
          {format(date, "d")}
        </div>
        {hovered && (
          <button
            onClick={(e) => { e.stopPropagation(); onAddClick(); }}
            className="ml-auto w-5 h-5 rounded-full bg-white/10 hover:bg-[#FF4D00] text-white/60 hover:text-white flex items-center justify-center transition-all"
            title="Add workout"
          >
            <Plus className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Workouts */}
      <div className="space-y-0.5">
        {workouts.slice(0, isWeekView ? 20 : 3).map((w) => (
          <WorkoutDraggable key={w.id} workout={w}>
            <WorkoutPill
              workout={w}
              onClick={() => onWorkoutClick(w)}
              onDelete={() => onDelete(w.id)}
              showTime={isWeekView}
            />
          </WorkoutDraggable>
        ))}
        {!isWeekView && workouts.length > 3 && (
          <div className="text-white/30 text-xs px-1">+{workouts.length - 3} more</div>
        )}
      </div>

      {/* Quick-add popover */}
      {addPopover}
    </div>
  );
}

export function WorkoutPill({
  workout,
  onClick,
  onDelete,
  isDragging,
  showTime,
}: {
  workout: CalendarWorkout;
  onClick?: () => void;
  onDelete?: () => void;
  isDragging?: boolean;
  showTime?: boolean;
}) {
  const wType = getWorkoutType(workout.type);
  const [showDel, setShowDel] = useState(false);

  return (
    <div
      onMouseEnter={() => setShowDel(true)}
      onMouseLeave={() => setShowDel(false)}
      onClick={onClick}
      className={`relative w-full text-left px-1.5 py-0.5 rounded text-xs font-medium cursor-pointer transition-all flex items-center gap-1 ${wType.color} bg-opacity-25 text-white hover:bg-opacity-40 ${isDragging ? "opacity-80 shadow-xl scale-105 rotate-1" : ""} ${workout.completed ? "opacity-50" : ""}`}
    >
      {workout.completed && <CheckCircle className="w-2.5 h-2.5 shrink-0" />}
      <span className="truncate flex-1">{workout.title}</span>
      {showTime && workout.estimatedMinutes && (
        <span className="text-white/40 text-xs shrink-0 ml-1">{workout.estimatedMinutes}m</span>
      )}
      {showDel && onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="shrink-0 ml-0.5 w-4 h-4 rounded flex items-center justify-center bg-red-500/30 hover:bg-red-500/60 text-red-300 transition-all"
          title="Delete"
        >
          <Trash2 className="w-2.5 h-2.5" />
        </button>
      )}
    </div>
  );
}
