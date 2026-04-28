"use client";

import { X, CheckCircle, Clock, Dumbbell, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { getWorkoutType, formatTime } from "@/lib/utils";

type Exercise = {
  id: string;
  name: string;
  sets: number | null;
  reps: string | null;
  weightKg: number | null;
  distanceM: number | null;
  durationSec: number | null;
  notes: string | null;
  order: number;
};

type Workout = {
  id: string;
  date: string;
  title: string;
  type: string;
  description: string | null;
  estimatedMinutes: number | null;
  completed: boolean;
  exercises: Exercise[];
};

export default function WorkoutDetailModal({
  workout,
  onClose,
  onToggleComplete,
  onDelete,
}: {
  workout: Workout;
  onClose: () => void;
  onToggleComplete: (id: string, completed: boolean) => void;
  onDelete?: (id: string) => void;
}) {
  const wType = getWorkoutType(workout.type);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative bg-[#13131f] border border-white/15 rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`p-6 border-b border-white/10`}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${wType.color} bg-opacity-20 flex items-center justify-center text-xl flex-shrink-0`}>
                {wType.icon}
              </div>
              <div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${wType.color} bg-opacity-20 text-white/70 font-medium`}>
                  {wType.label}
                </span>
                <h2 className="text-white font-black text-lg mt-1">{workout.title}</h2>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-white/40 text-xs">{format(new Date(workout.date), "EEEE, d MMM yyyy")}</span>
                  {workout.estimatedMinutes && (
                    <span className="text-white/40 text-xs flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {workout.estimatedMinutes} min
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button onClick={onClose} className="text-white/40 hover:text-white transition-colors flex-shrink-0">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {workout.description && (
            <div>
              <p className="text-white/60 text-sm leading-relaxed">{workout.description}</p>
            </div>
          )}

          {workout.exercises.length > 0 && (
            <div>
              <h3 className="text-white/50 text-xs uppercase tracking-wide font-medium mb-3 flex items-center gap-2">
                <Dumbbell className="w-3.5 h-3.5" />
                Exercises
              </h3>
              <div className="space-y-2">
                {workout.exercises.map((ex, i) => (
                  <div key={ex.id} className="flex items-start gap-3 bg-white/4 rounded-xl p-3">
                    <span className="text-white/30 text-xs w-5 flex-shrink-0 mt-0.5">{i + 1}.</span>
                    <div className="flex-1">
                      <p className="text-white text-sm font-medium">{ex.name}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                        {ex.sets && ex.reps && (
                          <span className="text-white/40 text-xs">{ex.sets} × {ex.reps}</span>
                        )}
                        {ex.weightKg && (
                          <span className="text-white/40 text-xs">{ex.weightKg}kg</span>
                        )}
                        {ex.distanceM && (
                          <span className="text-white/40 text-xs">{ex.distanceM >= 1000 ? `${ex.distanceM / 1000}km` : `${ex.distanceM}m`}</span>
                        )}
                        {ex.durationSec && (
                          <span className="text-white/40 text-xs">{formatTime(ex.durationSec)}</span>
                        )}
                        {ex.notes && (
                          <span className="text-white/30 text-xs italic">{ex.notes}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/10 flex gap-2">
          <button
            onClick={() => onToggleComplete(workout.id, !workout.completed)}
            className={`flex-1 flex items-center justify-center gap-2 font-semibold py-3 rounded-xl transition-all ${
              workout.completed
                ? "bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30"
                : "bg-[#FF4D00] hover:bg-[#e64400] text-white"
            }`}
          >
            <CheckCircle className="w-5 h-5" />
            {workout.completed ? "✓ Completed — Undo" : "Mark Complete"}
          </button>
          {onDelete && (
            <button
              onClick={() => onDelete(workout.id)}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/20 transition-all"
              title="Delete workout"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
