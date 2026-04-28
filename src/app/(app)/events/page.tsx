"use client";

import { useState, useEffect } from "react";
import { Globe, MapPin, Calendar, ExternalLink, Search, Filter, CheckCircle2, Star } from "lucide-react";
import { differenceInDays, format, isBefore } from "date-fns";
import { HYROX_EVENTS, REGIONS, type HyroxEvent } from "@/lib/hyroxEvents";
import toast from "react-hot-toast";

type SavedEvent = {
  eventId: string;
  going: boolean;
};

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState<string>("All");
  const [savedEvents, setSavedEvents] = useState<Record<string, SavedEvent>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/events")
      .then((r) => r.json())
      .then((data: SavedEvent[]) => {
        const map: Record<string, SavedEvent> = {};
        if (Array.isArray(data)) {
          data.forEach((e) => { map[e.eventId] = e; });
        }
        setSavedEvents(map);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleToggle(eventId: string, field: "going" | "saved") {
    const current = savedEvents[eventId];
    const isGoing = field === "going" ? !(current?.going) : (current?.going ?? false);
    const isSaved = field === "saved"
      ? (current ? false : true)  // toggle save: if exists remove, else add
      : true;

    // Optimistic update
    if (field === "saved" && current && !current.going) {
      // Remove entirely
      setSavedEvents((prev) => {
        const next = { ...prev };
        delete next[eventId];
        return next;
      });
      await fetch("/api/events", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      toast("Event removed");
      return;
    }

    const updated: SavedEvent = { eventId, going: isGoing };
    setSavedEvents((prev) => ({ ...prev, [eventId]: updated }));

    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, going: isGoing }),
    });

    if (field === "going") {
      toast.success(isGoing ? "You're going! 🎉 Added to your list." : "Marked as not going");
    } else {
      toast.success("Event saved ⭐");
    }
  }

  const now = new Date();

  const filtered = HYROX_EVENTS.filter((e) => {
    const q = search.toLowerCase();
    const matchRegion = region === "All" || e.region === region;
    const matchSearch =
      !q ||
      e.city.toLowerCase().includes(q) ||
      e.country.toLowerCase().includes(q) ||
      e.name.toLowerCase().includes(q);
    return matchRegion && matchSearch;
  }).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

  const upcoming = filtered.filter((e) => !isBefore(new Date(e.endDate), now));
  const past = filtered.filter((e) => isBefore(new Date(e.endDate), now));

  const goingCount = Object.values(savedEvents).filter((e) => e.going).length;
  const savedCount = Object.keys(savedEvents).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Globe className="w-8 h-8 text-[#FF4D00]" />
            Find a Hyrox Race
          </h1>
          <p className="text-white/50 mt-1 text-sm">
            {HYROX_EVENTS.length} events · sourced from hyrox.com · updated Apr 2026
          </p>
        </div>

        {/* Your races summary */}
        {(goingCount > 0 || savedCount > 0) && (
          <div className="flex gap-3">
            {goingCount > 0 && (
              <div className="bg-[#FF4D00]/15 border border-[#FF4D00]/30 rounded-xl px-4 py-2 text-center">
                <div className="text-[#FF4D00] font-black text-xl">{goingCount}</div>
                <div className="text-[#FF4D00]/70 text-xs">race{goingCount > 1 ? "s" : ""} entered</div>
              </div>
            )}
            {savedCount > goingCount && (
              <div className="bg-white/8 border border-white/15 rounded-xl px-4 py-2 text-center">
                <div className="text-white font-black text-xl">{savedCount}</div>
                <div className="text-white/50 text-xs">saved</div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* "I'm going" banner */}
      {goingCount > 0 && (
        <div className="mb-6 bg-green-500/10 border border-green-500/20 rounded-2xl p-4">
          <p className="text-green-400 font-semibold text-sm mb-2 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Your upcoming races
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.keys(savedEvents)
              .filter((id) => savedEvents[id].going)
              .map((id) => {
                const event = HYROX_EVENTS.find((e) => e.id === id);
                if (!event) return null;
                const days = differenceInDays(new Date(event.startDate), now);
                return (
                  <div key={id} className="bg-green-500/15 border border-green-500/20 rounded-xl px-3 py-1.5 flex items-center gap-2">
                    <span className="text-green-300 text-sm font-semibold">{event.city}</span>
                    <span className="text-green-300/50 text-xs">
                      {days > 0 ? `${days}d away` : format(new Date(event.startDate), "d MMM")}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Search + region filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            placeholder="Search city, country or event…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/8 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF4D00]/60 text-sm"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-white/30 shrink-0" />
          {REGIONS.map((r) => (
            <button
              key={r}
              onClick={() => setRegion(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                region === r
                  ? "bg-[#FF4D00] border-[#FF4D00] text-white"
                  : "bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white/30"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Upcoming events */}
      {upcoming.length > 0 && (
        <div className="mb-10">
          <h2 className="text-white font-bold text-lg mb-4">
            Upcoming ({upcoming.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {upcoming.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                saved={savedEvents[event.id]}
                loading={loading}
                onToggle={handleToggle}
              />
            ))}
          </div>
        </div>
      )}

      {/* Past events */}
      {past.length > 0 && (
        <div>
          <h2 className="text-white/30 font-bold text-lg mb-4">Past ({past.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 opacity-40">
            {past.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                saved={undefined}
                loading={false}
                onToggle={() => {}}
                isPast
              />
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-16 text-white/30">
          <Globe className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No events match your search</p>
        </div>
      )}

      <p className="text-white/20 text-xs text-center mt-10">
        Data sourced from hyrox.com · Dates may change · Always verify before registering ·{" "}
        <a href="https://hyrox.com/find-my-race/" target="_blank" rel="noopener noreferrer" className="underline hover:text-white/40">
          View official race finder →
        </a>
      </p>
    </div>
  );
}

function EventCard({
  event,
  saved,
  loading,
  onToggle,
  isPast = false,
}: {
  event: HyroxEvent;
  saved: SavedEvent | undefined;
  loading: boolean;
  onToggle: (id: string, field: "going" | "saved") => void;
  isPast?: boolean;
}) {
  const now = new Date();
  const start = new Date(event.startDate);
  const daysAway = differenceInDays(start, now);
  const isTBA = event.startDate === "2026-12-31" && event.endDate === "2026-12-31";
  const isGoing = saved?.going ?? false;
  const isSaved = !!saved;

  return (
    <div className={`bg-white/5 border rounded-2xl overflow-hidden transition-all group ${
      isGoing
        ? "border-green-500/40 shadow-lg shadow-green-500/10"
        : isSaved
        ? "border-[#FF4D00]/30"
        : "border-white/10 hover:border-white/20"
    }`}>
      {/* Image */}
      <div className="relative h-36 overflow-hidden">
        <img
          src={event.img}
          alt={event.city}
          className="w-full h-full object-cover opacity-70 group-hover:opacity-90 group-hover:scale-105 transition-all duration-500"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/70 to-transparent" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1">
          {isGoing && (
            <span className="bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> I&apos;m going!
            </span>
          )}
          {!isPast && !isTBA && daysAway <= 60 && daysAway > 0 && !isGoing && (
            <span className="bg-[#FF4D00] text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {daysAway}d away
            </span>
          )}
          {!event.ticketsAvailable && !isPast && (
            <span className="bg-black/60 backdrop-blur-sm text-white/60 text-xs px-2 py-0.5 rounded-full">
              Date TBC
            </span>
          )}
        </div>

        {/* Save star */}
        {!isPast && (
          <button
            onClick={() => onToggle(event.id, "saved")}
            disabled={loading}
            className={`absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-sm border transition-all ${
              isSaved
                ? "bg-[#FF4D00]/80 border-[#FF4D00] text-white"
                : "bg-black/40 border-white/20 text-white/60 hover:text-white"
            }`}
            title={isSaved ? "Unsave" : "Save event"}
          >
            <Star className={`w-3.5 h-3.5 ${isSaved ? "fill-white" : ""}`} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="text-white font-black text-sm leading-tight mb-2">{event.name}</h3>
        <div className="flex items-center gap-1.5 text-white/50 text-xs mb-1">
          <MapPin className="w-3 h-3 shrink-0" />
          {event.venue !== event.city ? event.venue : `${event.city}, ${event.country}`}
        </div>
        <div className="flex items-center gap-1.5 text-white/50 text-xs mb-4">
          <Calendar className="w-3 h-3 shrink-0" />
          {isTBA
            ? "Date coming soon"
            : event.startDate === event.endDate
            ? format(start, "d MMMM yyyy")
            : `${format(start, "d")}–${format(new Date(event.endDate), "d MMM yyyy")}`}
          {!isPast && !isTBA && daysAway > 0 && (
            <span className="text-white/25 ml-1">· {daysAway}d</span>
          )}
        </div>

        {!isPast && (
          <div className="flex gap-2">
            {/* I'm going button */}
            <button
              onClick={() => onToggle(event.id, "going")}
              disabled={loading}
              className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-bold py-2.5 rounded-xl border transition-all ${
                isGoing
                  ? "bg-green-500/20 border-green-500/40 text-green-400 hover:bg-green-500/30"
                  : "bg-white/8 border-white/15 text-white/70 hover:text-white hover:border-white/30"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isGoing ? "I'm going ✓" : "I'm going"}
            </button>

            {/* Register button */}
            <a
              href={event.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1 bg-[#FF4D00] hover:bg-[#e64400] text-white text-xs font-semibold px-3 py-2.5 rounded-xl transition-all"
              title="Register on hyrox.com"
            >
              Register
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
