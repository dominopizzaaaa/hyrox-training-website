"use client";

import { useState, useEffect } from "react";
import { format, subDays, differenceInDays } from "date-fns";
import { BarChart3, Plus, X, CheckCircle, Clock, TrendingUp } from "lucide-react";
import { getWorkoutType, WORKOUT_TYPES } from "@/lib/utils";
import toast from "react-hot-toast";

type Log = {
  id: string;
  date: string;
  title: string;
  type: string;
  notes: string | null;
  rpe: number | null;
  durationMin: number | null;
  completed: boolean;
};

const RPE_COLORS = ["", "bg-green-500", "bg-green-400", "bg-lime-400", "bg-yellow-400", "bg-yellow-500", "bg-orange-400", "bg-orange-500", "bg-red-400", "bg-red-500", "bg-red-600"];
const RPE_LABELS = ["", "Very Easy", "Easy", "Moderate", "Somewhat Hard", "Hard", "Hard+", "Very Hard", "Extremely Hard", "Max Effort", "100%"];

export default function ProgressPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLogForm, setShowLogForm] = useState(false);

  const [form, setForm] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    title: "",
    type: "long_run",
    notes: "",
    rpe: 7,
    durationMin: 60,
  });

  useEffect(() => {
    fetch("/api/logs")
      .then((r) => r.json())
      .then((data) => {
        setLogs(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleLog(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form }),
    });
    if (res.ok) {
      const newLog = await res.json();
      setLogs((prev) => [newLog, ...prev]);
      toast.success("Workout logged! 💪");
      setShowLogForm(false);
      setForm({ date: format(new Date(), "yyyy-MM-dd"), title: "", type: "long_run", notes: "", rpe: 7, durationMin: 60 });
    } else {
      toast.error("Failed to log workout");
    }
  }

  // Stats
  const last7 = logs.filter((l) => differenceInDays(new Date(), new Date(l.date)) <= 7);
  const last30 = logs.filter((l) => differenceInDays(new Date(), new Date(l.date)) <= 30);
  const totalMin = last30.reduce((a, l) => a + (l.durationMin ?? 0), 0);
  const avgRpe = last7.length > 0 ? (last7.reduce((a, l) => a + (l.rpe ?? 0), 0) / last7.filter((l) => l.rpe).length).toFixed(1) : "—";

  // Weekly volume chart (last 8 weeks)
  const weeklyData = Array.from({ length: 8 }, (_, i) => {
    const weekStart = subDays(new Date(), (7 - i) * 7 + 7);
    const weekEnd = subDays(new Date(), (7 - i) * 7);
    const weekLogs = logs.filter((l) => {
      const d = new Date(l.date);
      return d >= weekStart && d <= weekEnd;
    });
    return {
      label: format(weekEnd, "dd/MM"),
      count: weekLogs.length,
      minutes: weekLogs.reduce((a, l) => a + (l.durationMin ?? 0), 0),
    };
  });
  const maxMinutes = Math.max(...weeklyData.map((w) => w.minutes), 1);

  // Type breakdown
  const typeCounts = logs.reduce<Record<string, number>>((acc, l) => {
    acc[l.type] = (acc[l.type] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-[#FF4D00]" />
            Progress
          </h1>
          <p className="text-white/50 mt-1">Track your training load and progress over time</p>
        </div>
        <button
          onClick={() => setShowLogForm(true)}
          className="flex items-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-semibold px-5 py-2.5 rounded-xl transition-all text-sm"
        >
          <Plus className="w-4 h-4" />
          Log Workout
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Sessions this week" value={`${last7.length}`} sub="workouts" color="text-blue-400" />
        <StatCard label="Sessions this month" value={`${last30.length}`} sub="workouts" color="text-purple-400" />
        <StatCard label="Minutes this month" value={`${totalMin}`} sub={`${Math.round(totalMin / 60)}h total`} color="text-green-400" />
        <StatCard label="Avg RPE (7d)" value={`${avgRpe}`} sub="rate of effort" color="text-orange-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: chart + breakdown */}
        <div className="lg:col-span-2 space-y-6">
          {/* Weekly volume bar chart */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-white font-bold mb-5 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#FF4D00]" />
              Weekly Training Volume
            </h2>
            <div className="flex items-end gap-2 h-40">
              {weeklyData.map((week) => (
                <div key={week.label} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex items-end justify-center" style={{ height: "120px" }}>
                    <div
                      className="w-full bg-[#FF4D00] rounded-t-lg transition-all hover:bg-[#ff6a2a] min-h-1"
                      style={{ height: `${(week.minutes / maxMinutes) * 120}px` }}
                      title={`${week.minutes} min, ${week.count} sessions`}
                    />
                  </div>
                  <span className="text-white/30 text-xs">{week.label}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-white/30 text-xs">8 weeks ago</span>
              <span className="text-white/30 text-xs">This week</span>
            </div>
          </div>

          {/* Workout type breakdown */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-white font-bold mb-4">Workout Type Breakdown</h2>
            <div className="space-y-3">
              {WORKOUT_TYPES.filter((t) => typeCounts[t.value]).map((wt) => {
                const count = typeCounts[wt.value] ?? 0;
                const pct = logs.length > 0 ? (count / logs.length) * 100 : 0;
                return (
                  <div key={wt.value} className="flex items-center gap-3">
                    <span className="text-lg w-6 flex-shrink-0">{wt.icon}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-white/70">{wt.label}</span>
                        <span className="text-white/40">{count} sessions</span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full ${wt.color} rounded-full`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
              {logs.length === 0 && (
                <p className="text-white/30 text-sm text-center py-4">No workouts logged yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Right: log list */}
        <div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <h2 className="text-white font-bold mb-4">Recent Sessions</h2>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-white/30 text-sm">No sessions logged yet</p>
                <button
                  onClick={() => setShowLogForm(true)}
                  className="mt-3 text-[#FF4D00] text-sm hover:underline"
                >
                  Log your first workout →
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto scrollbar-hide">
                {logs.map((log) => {
                  const wt = getWorkoutType(log.type);
                  return (
                    <div key={log.id} className="flex items-start gap-3 p-3 bg-white/3 hover:bg-white/6 rounded-xl transition-colors">
                      <span className="text-xl flex-shrink-0">{wt.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold truncate">{log.title}</p>
                        <p className="text-white/40 text-xs">{format(new Date(log.date), "d MMM yyyy")}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {log.durationMin && (
                            <span className="text-white/40 text-xs flex items-center gap-0.5">
                              <Clock className="w-3 h-3" />{log.durationMin}m
                            </span>
                          )}
                          {log.rpe && (
                            <span className={`text-xs px-1.5 py-0.5 rounded ${RPE_COLORS[log.rpe]} bg-opacity-20 text-white/70`}>
                              RPE {log.rpe}
                            </span>
                          )}
                        </div>
                        {log.notes && (
                          <p className="text-white/30 text-xs mt-1 line-clamp-2">{log.notes}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Log modal */}
      {showLogForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowLogForm(false)}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div
            className="relative bg-[#13131f] border border-white/15 rounded-2xl w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-white font-black text-lg">Log Workout</h2>
                <button onClick={() => setShowLogForm(false)} className="text-white/40 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleLog} className="space-y-4">
                <div>
                  <label className="text-white/60 text-sm mb-1 block">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FF4D00]/60"
                  />
                </div>
                <div>
                  <label className="text-white/60 text-sm mb-1 block">Title</label>
                  <input
                    placeholder="e.g. Morning run"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    required
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF4D00]/60"
                  />
                </div>
                <div>
                  <label className="text-white/60 text-sm mb-1 block">Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FF4D00]/60"
                  >
                    {WORKOUT_TYPES.map((t) => (
                      <option key={t.value} value={t.value} className="bg-[#13131f]">
                        {t.icon} {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-white/60 text-sm mb-1 block">Duration (min)</label>
                    <input
                      type="number"
                      value={form.durationMin}
                      onChange={(e) => setForm((f) => ({ ...f, durationMin: +e.target.value }))}
                      className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FF4D00]/60"
                    />
                  </div>
                  <div>
                    <label className="text-white/60 text-sm mb-1 block">RPE (1-10)</label>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={form.rpe}
                      onChange={(e) => setForm((f) => ({ ...f, rpe: +e.target.value }))}
                      className="w-full mt-3 accent-[#FF4D00]"
                    />
                    <div className="flex justify-between">
                      <span className="text-white/30 text-xs">1</span>
                      <span className={`text-xs font-bold ${RPE_COLORS[form.rpe]} px-2 py-0.5 rounded bg-opacity-30 text-white`}>
                        RPE {form.rpe} – {RPE_LABELS[form.rpe]}
                      </span>
                      <span className="text-white/30 text-xs">10</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-white/60 text-sm mb-1 block">Notes</label>
                  <textarea
                    placeholder="How did it feel? Any PRs?"
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    rows={3}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF4D00]/60 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-bold py-3 rounded-xl transition-all"
                >
                  <CheckCircle className="w-5 h-5" />
                  Save Session
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
      <p className="text-white/40 text-xs uppercase tracking-wide mb-2">{label}</p>
      <p className={`text-2xl font-black ${color}`}>{value}</p>
      <p className="text-white/30 text-xs mt-1">{sub}</p>
    </div>
  );
}
