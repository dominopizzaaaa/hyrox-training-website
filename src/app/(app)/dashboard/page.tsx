import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDailyQuote, formatTime, getWorkoutType } from "@/lib/utils";
import Link from "next/link";
import { Calendar, Target, Trophy, Flame, Clock, ChevronRight, Quote } from "lucide-react";
import { differenceInDays, format, isToday, isTomorrow } from "date-fns";

export default async function DashboardPage() {
  const session = await auth();
  const userId = (session?.user as { id: string } | undefined)?.id ?? "";

  const [profile, plans, logs] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.trainingPlan.findMany({
      where: { userId },
      include: {
        workouts: { include: { exercises: true }, orderBy: { date: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 1,
    }),
    prisma.workoutLog.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 30,
    }),
  ]);

  const quote = getDailyQuote();
  const plan = plans[0] ?? null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayWorkout = plan?.workouts.find((w) => {
    const d = new Date(w.date);
    d.setHours(0, 0, 0, 0);
    return d.getTime() === today.getTime();
  });

  const upcomingWorkouts = plan?.workouts
    .filter((w) => {
      const d = new Date(w.date);
      d.setHours(0, 0, 0, 0);
      return d.getTime() > today.getTime();
    })
    .slice(0, 5) ?? [];

  const daysToRace = profile?.targetRaceDate
    ? differenceInDays(new Date(profile.targetRaceDate), new Date())
    : null;

  const completedWorkouts = plan?.workouts.filter((w) => w.completed).length ?? 0;
  const totalWorkouts = plan?.workouts.length ?? 0;
  const progressPct = totalWorkouts > 0 ? Math.round((completedWorkouts / totalWorkouts) * 100) : 0;

  const weeklyLogs = logs.filter((l) => {
    const diff = differenceInDays(new Date(), new Date(l.date));
    return diff <= 7;
  });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  const firstName = user?.name?.split(" ")[0] ?? "Athlete";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-black text-white">
          Good {getGreeting()}, {firstName} 👋
        </h1>
        <p className="text-white/50 mt-1">
          {format(new Date(), "EEEE, d MMMM yyyy")}
        </p>
      </div>

      {/* Top stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={<Clock className="w-5 h-5 text-[#FF4D00]" />}
          label="Race Countdown"
          value={daysToRace !== null ? `${daysToRace}d` : "—"}
          sub={profile?.raceLocation ?? "Set race date"}
          href="/goals"
        />
        <StatCard
          icon={<Flame className="w-5 h-5 text-orange-400" />}
          label="This Week"
          value={`${weeklyLogs.length}`}
          sub="sessions logged"
          href="/progress"
        />
        <StatCard
          icon={<Trophy className="w-5 h-5 text-yellow-400" />}
          label="Plan Progress"
          value={`${progressPct}%`}
          sub={`${completedWorkouts} / ${totalWorkouts} workouts`}
          href="/calendar"
        />
        <StatCard
          icon={<Target className="w-5 h-5 text-green-400" />}
          label="Target Time"
          value={profile?.targetHyroxTimeSeconds ? formatTime(profile.targetHyroxTimeSeconds) : "—"}
          sub={profile?.targetCategory ?? "Set your goal"}
          href="/goals"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left col */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's workout */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#FF4D00]" />
                Today&apos;s Workout
              </h2>
              <Link href="/calendar" className="text-sm text-[#FF4D00] hover:text-[#ff6a2a] flex items-center gap-1">
                View calendar <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {todayWorkout ? (
              <TodayWorkoutCard workout={todayWorkout} />
            ) : plan ? (
              <div className="text-center py-10 text-white/40">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>Rest day — recover well!</p>
                <p className="text-sm mt-1">No workout scheduled for today.</p>
              </div>
            ) : (
              <div className="text-center py-10">
                <div className="w-16 h-16 bg-[#FF4D00]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Target className="w-8 h-8 text-[#FF4D00]" />
                </div>
                <p className="text-white font-semibold mb-2">No training plan yet</p>
                <p className="text-white/40 text-sm mb-4">Generate an AI plan based on your profile</p>
                <Link
                  href="/calendar"
                  className="inline-flex items-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-semibold px-6 py-3 rounded-xl transition-all text-sm"
                >
                  Generate My Plan
                </Link>
              </div>
            )}
          </div>

          {/* Upcoming workouts */}
          {upcomingWorkouts.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-4">Coming Up</h2>
              <div className="space-y-3">
                {upcomingWorkouts.map((w) => {
                  const wType = getWorkoutType(w.type);
                  const d = new Date(w.date);
                  return (
                    <div key={w.id} className="flex items-center gap-4 p-3 rounded-xl bg-white/3 hover:bg-white/6 transition-colors">
                      <div className={`w-2.5 h-2.5 rounded-full ${wType.color} flex-shrink-0`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{w.title}</p>
                        <p className="text-white/40 text-xs">{wType.label}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-white/60 text-xs font-medium">
                          {isToday(d) ? "Today" : isTomorrow(d) ? "Tomorrow" : format(d, "EEE d MMM")}
                        </p>
                        {w.estimatedMinutes && (
                          <p className="text-white/30 text-xs">{w.estimatedMinutes} min</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right col */}
        <div className="space-y-6">
          {/* Daily quote */}
          <div className="bg-linear-to-br from-[#FF4D00]/20 to-[#FF4D00]/5 border border-[#FF4D00]/20 rounded-2xl p-6">
            <Quote className="w-8 h-8 text-[#FF4D00] mb-4 opacity-60" />
            <p className="text-white text-base leading-relaxed font-medium italic mb-4">
              &ldquo;{quote.quote}&rdquo;
            </p>
            <p className="text-[#FF4D00] text-sm font-semibold">— {quote.author}</p>
          </div>

          {/* Profile summary */}
          {profile ? (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h3 className="text-white font-bold mb-4 flex items-center justify-between">
                Your Profile
                <Link href="/onboarding" className="text-xs text-[#FF4D00] hover:underline">Edit</Link>
              </h3>
              <div className="space-y-3">
                {profile.pr5kSeconds && (
                  <ProfileRow label="5K PR" value={formatTime(profile.pr5kSeconds)} />
                )}
                {profile.pr10kSeconds && (
                  <ProfileRow label="10K PR" value={formatTime(profile.pr10kSeconds)} />
                )}
                {profile.prHalfMaraSeconds && (
                  <ProfileRow label="Half Marathon" value={formatTime(profile.prHalfMaraSeconds)} />
                )}
                {profile.squatPrKg && (
                  <ProfileRow label="Squat PR" value={`${profile.squatPrKg}kg`} />
                )}
                {profile.deadliftPrKg && (
                  <ProfileRow label="Deadlift PR" value={`${profile.deadliftPrKg}kg`} />
                )}
                {profile.prevHyroxTimeSeconds && (
                  <ProfileRow label="Previous Hyrox" value={formatTime(profile.prevHyroxTimeSeconds)} />
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center">
              <p className="text-white/50 text-sm mb-3">Complete your profile for a personalised plan</p>
              <Link href="/onboarding" className="text-[#FF4D00] text-sm font-semibold hover:underline">
                Set up profile →
              </Link>
            </div>
          )}

          {/* Quick links */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h3 className="text-white font-bold mb-4">Quick Actions</h3>
            <div className="space-y-2">
              {[
                { href: "/calendar", label: "View training calendar", icon: "📅" },
                { href: "/goals", label: "Check split targets", icon: "🎯" },
                { href: "/events", label: "Find a Hyrox race", icon: "🌍" },
                { href: "/progress", label: "Log a workout", icon: "📊" },
              ].map(({ href, label, icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/8 transition-colors text-sm text-white/70 hover:text-white"
                >
                  <span>{icon}</span>
                  {label}
                  <ChevronRight className="w-4 h-4 ml-auto opacity-40" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

function StatCard({
  icon, label, value, sub, href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  href: string;
}) {
  return (
    <Link href={href} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/8 hover:border-white/20 transition-all group block">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <span className="text-white/50 text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-2xl font-black text-white">{value}</div>
      <div className="text-white/40 text-xs mt-1">{sub}</div>
    </Link>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-white/50 text-sm">{label}</span>
      <span className="text-white text-sm font-semibold">{value}</span>
    </div>
  );
}

function TodayWorkoutCard({ workout }: { workout: { id: string; title: string; type: string; description: string | null; estimatedMinutes: number | null; completed: boolean; exercises: { id: string; name: string; sets: number | null; reps: string | null; weightKg: number | null; distanceM: number | null; durationSec: number | null; notes: string | null; order: number }[] } }) {
  const wType = getWorkoutType(workout.type);
  return (
    <div>
      <div className="flex items-start gap-4 mb-4">
        <div className={`w-12 h-12 rounded-xl ${wType.color} bg-opacity-20 flex items-center justify-center text-2xl flex-shrink-0`}>
          {wType.icon}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded-full ${wType.color} bg-opacity-20 text-white/80 font-medium`}>
              {wType.label}
            </span>
            {workout.completed && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 font-medium">
                ✓ Completed
              </span>
            )}
            {workout.estimatedMinutes && (
              <span className="text-xs text-white/40">{workout.estimatedMinutes} min</span>
            )}
          </div>
          <h3 className="text-white font-bold text-lg mt-1">{workout.title}</h3>
          {workout.description && (
            <p className="text-white/50 text-sm mt-1 leading-relaxed line-clamp-3">{workout.description}</p>
          )}
        </div>
      </div>

      {workout.exercises.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-white/50 text-xs uppercase tracking-wide font-medium">Exercises</p>
          {workout.exercises.slice(0, 6).map((ex) => (
            <div key={ex.id} className="flex items-center gap-3 text-sm bg-white/3 rounded-lg px-3 py-2">
              <span className="text-white font-medium flex-1">{ex.name}</span>
              <span className="text-white/40 text-xs">
                {ex.sets && ex.reps ? `${ex.sets}×${ex.reps}` : ""}
                {ex.weightKg ? ` @ ${ex.weightKg}kg` : ""}
                {ex.distanceM ? ` ${ex.distanceM}m` : ""}
                {ex.durationSec ? ` ${Math.round(ex.durationSec / 60)}min` : ""}
              </span>
            </div>
          ))}
          {workout.exercises.length > 6 && (
            <p className="text-white/30 text-xs pl-3">+{workout.exercises.length - 6} more exercises</p>
          )}
        </div>
      )}

      <div className="mt-5 flex gap-3">
        <Link
          href="/calendar"
          className="flex-1 text-center bg-[#FF4D00] hover:bg-[#e64400] text-white font-semibold py-2.5 rounded-xl transition-all text-sm"
        >
          {workout.completed ? "View in Calendar" : "Mark Complete"}
        </Link>
        <Link
          href="/progress"
          className="px-4 bg-white/8 hover:bg-white/15 border border-white/15 text-white font-medium py-2.5 rounded-xl transition-all text-sm"
        >
          Log
        </Link>
      </div>
    </div>
  );
}
