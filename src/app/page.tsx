import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ArrowRight, Zap, Calendar, Target, BarChart3, Globe, Brain } from "lucide-react";

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const features = [
    {
      icon: Brain,
      title: "AI Training Plans",
      desc: "Claude AI generates a fully personalised plan based on your fitness level, PRs, and race date.",
    },
    {
      icon: Calendar,
      title: "Drag & Drop Calendar",
      desc: "See every workout at a glance. Drag sessions to any day to customise your schedule.",
    },
    {
      icon: Target,
      title: "Goal Time Calculator",
      desc: "Set your target finish time. Get per-station and per-run split goals that auto-adjust.",
    },
    {
      icon: BarChart3,
      title: "Progress Tracking",
      desc: "Log every session, track RPE, and watch your fitness score climb over time.",
    },
    {
      icon: Globe,
      title: "Race Finder",
      desc: "Find the next Hyrox event near you. Get a countdown to race day on your dashboard.",
    },
    {
      icon: Zap,
      title: "Daily Motivation",
      desc: "A fresh inspirational quote and today's key workout waiting for you every morning.",
    },
  ];

  const stations = [
    { num: "01", name: "SkiErg", desc: "1,000m", img: "https://images.unsplash.com/photo-1574680178050-55c6a6a96e0a?w=400&q=70&auto=format&fit=crop" },
    { num: "02", name: "Sled Push", desc: "50m / 152kg", img: "https://images.unsplash.com/photo-1549060279-7e168fcee0c2?w=400&q=70&auto=format&fit=crop" },
    { num: "03", name: "Sled Pull", desc: "50m / 103kg", img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&q=70&auto=format&fit=crop" },
    { num: "04", name: "Burpee Broad Jump", desc: "80m", img: "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=400&q=70&auto=format&fit=crop" },
    { num: "05", name: "Rowing", desc: "1,000m", img: "https://images.unsplash.com/photo-1530655638484-c9e1e61e054c?w=400&q=70&auto=format&fit=crop" },
    { num: "06", name: "Farmers Carry", desc: "200m / 24kg", img: "https://images.unsplash.com/photo-1517963879433-6ad2a56fcd82?w=400&q=70&auto=format&fit=crop" },
    { num: "07", name: "Sandbag Lunges", desc: "100m / 20kg", img: "https://images.unsplash.com/photo-1554344728-77cf90d9ed26?w=400&q=70&auto=format&fit=crop" },
    { num: "08", name: "Wall Balls", desc: "100 reps / 6kg", img: "https://images.unsplash.com/photo-1576678927484-cc907957088c?w=400&q=70&auto=format&fit=crop" },
  ];

  return (
    <div className="min-h-screen bg-linear-to-br from-[#0a0a0f] via-[#0f0a00] to-[#1a0500]">
      {/* Hero */}
      <section className="relative min-h-screen flex flex-col">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1920&q=80&auto=format&fit=crop"
            alt="Athlete training"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-linear-to-b from-black/30 via-[#0a0a0f]/60 to-[#0a0a0f]" />
        </div>

        <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 py-6">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-[#FF4D00] rounded-xl flex items-center justify-center shadow-lg shadow-[#FF4D00]/30">
              <span className="text-white font-black text-sm">HX</span>
            </div>
            <span className="text-white font-bold text-xl">HyroxPro</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-white/70 hover:text-white text-sm font-medium px-4 py-2 transition-colors">
              Sign in
            </Link>
            <Link href="/register" className="bg-[#FF4D00] hover:bg-[#e64400] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all hover:shadow-lg hover:shadow-[#FF4D00]/30 hover:-translate-y-0.5">
              Start Free
            </Link>
          </div>
        </nav>

        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-20">
          <div className="inline-flex items-center gap-2 bg-[#FF4D00]/15 border border-[#FF4D00]/30 rounded-full px-4 py-1.5 text-sm text-[#FF4D00] font-medium mb-8">
            <Zap className="w-3.5 h-3.5" />
            AI-Powered Hyrox Training
          </div>
          <h1 className="text-5xl sm:text-7xl font-black text-white leading-tight mb-6 max-w-4xl">
            Train Smarter.{" "}
            <span className="text-transparent bg-clip-text bg-linear-to-r from-[#FF4D00] to-[#ff8c00]">
              Race Faster.
            </span>
          </h1>
          <p className="text-xl text-white/60 max-w-2xl mb-10 leading-relaxed">
            Personalised Hyrox training plans built around your fitness level, PRs, and race goal.
            Drag-and-drop scheduling, AI coaching, and split-time calculators — all in one place.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <Link href="/register" className="flex items-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-bold text-lg px-8 py-4 rounded-2xl transition-all hover:shadow-2xl hover:shadow-[#FF4D00]/40 hover:-translate-y-1">
              Build My Plan
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="/login" className="flex items-center gap-2 bg-white/8 hover:bg-white/15 border border-white/15 text-white font-semibold text-lg px-8 py-4 rounded-2xl transition-all">
              Sign In
            </Link>
          </div>
        </div>

        <div className="relative z-10 border-t border-white/8 bg-white/3 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-6 py-8 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[
              { value: "8", label: "Stations Mastered" },
              { value: "8km", label: "Total Run Distance" },
              { value: "AI", label: "Personalised Plans" },
              { value: "∞", label: "Potential" },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-3xl font-black text-[#FF4D00]">{value}</div>
                <div className="text-sm text-white/50 mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black text-white mb-4">Everything a Hyrox athlete needs</h2>
            <p className="text-white/50 text-lg max-w-xl mx-auto">
              From your first training session to race day — HyroxPro has every tool you need.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/8 hover:border-[#FF4D00]/30 transition-all group">
                <div className="w-12 h-12 bg-[#FF4D00]/15 rounded-xl flex items-center justify-center mb-4 group-hover:bg-[#FF4D00]/25 transition-colors">
                  <Icon className="w-6 h-6 text-[#FF4D00]" />
                </div>
                <h3 className="text-white font-bold text-lg mb-2">{title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stations */}
      <section className="py-20 px-6 border-y border-white/5">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-black text-white mb-3">The 8 Hyrox Stations</h2>
          <p className="text-white/50 mb-10">Master every station. Your plan includes targeted drills for each.</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {stations.map(({ num, name, desc, img }) => (
              <div key={num} className="relative rounded-xl overflow-hidden group cursor-pointer">
                <img src={img} alt={name} className="w-full h-32 object-cover opacity-60 group-hover:opacity-80 transition-opacity" />
                <div className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="text-[#FF4D00] text-xs font-bold">{num}</div>
                  <div className="text-white text-sm font-bold">{name}</div>
                  <div className="text-white/50 text-xs">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-4xl font-black text-white mb-4">Ready to go sub-60?</h2>
          <p className="text-white/50 text-lg mb-10">
            Create your free account and get your AI training plan in under 2 minutes.
          </p>
          <Link href="/register" className="inline-flex items-center gap-2 bg-[#FF4D00] hover:bg-[#e64400] text-white font-bold text-xl px-10 py-5 rounded-2xl transition-all hover:shadow-2xl hover:shadow-[#FF4D00]/40 hover:-translate-y-1">
            Start Training — Free
            <ArrowRight className="w-6 h-6" />
          </Link>
        </div>
      </section>
    </div>
  );
}
