"use client";

import { useState } from "react";
import { Globe, MapPin, Calendar, ExternalLink, Search, Filter } from "lucide-react";
import { differenceInDays, format } from "date-fns";

type HyroxEvent = {
  id: string;
  name: string;
  city: string;
  country: string;
  date: string;
  venue: string;
  region: string;
  registrationUrl: string;
  img: string;
};

// Curated Hyrox 2025/2026 season events (publicly known)
const EVENTS: HyroxEvent[] = [
  { id: "1", name: "HYROX Singapore", city: "Singapore", country: "Singapore", date: "2026-06-27", venue: "Singapore EXPO", region: "Asia", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=600&q=70&auto=format&fit=crop" },
  { id: "2", name: "HYROX Sydney", city: "Sydney", country: "Australia", date: "2026-05-10", venue: "ICC Sydney", region: "Asia Pacific", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=600&q=70&auto=format&fit=crop" },
  { id: "3", name: "HYROX London", city: "London", country: "UK", date: "2026-04-11", venue: "ExCeL London", region: "Europe", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&q=70&auto=format&fit=crop" },
  { id: "4", name: "HYROX Berlin", city: "Berlin", country: "Germany", date: "2026-03-21", venue: "Messe Berlin", region: "Europe", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1560969184-10fe8719e047?w=600&q=70&auto=format&fit=crop" },
  { id: "5", name: "HYROX New York", city: "New York", country: "USA", date: "2026-05-30", venue: "Javits Center", region: "Americas", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=600&q=70&auto=format&fit=crop" },
  { id: "6", name: "HYROX Dubai", city: "Dubai", country: "UAE", date: "2026-02-28", venue: "Dubai World Trade Centre", region: "Middle East", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&q=70&auto=format&fit=crop" },
  { id: "7", name: "HYROX Paris", city: "Paris", country: "France", date: "2026-04-25", venue: "Paris Le Bourget", region: "Europe", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&q=70&auto=format&fit=crop" },
  { id: "8", name: "HYROX Amsterdam", city: "Amsterdam", country: "Netherlands", date: "2026-06-06", venue: "RAI Amsterdam", region: "Europe", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1534351590666-13e3e96b5017?w=600&q=70&auto=format&fit=crop" },
  { id: "9", name: "HYROX Melbourne", city: "Melbourne", country: "Australia", date: "2026-07-19", venue: "MCEC", region: "Asia Pacific", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1514395462725-fb4566210144?w=600&q=70&auto=format&fit=crop" },
  { id: "10", name: "HYROX Toronto", city: "Toronto", country: "Canada", date: "2026-06-13", venue: "Metro Toronto Convention Centre", region: "Americas", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1517090504586-fde19ea6066f?w=600&q=70&auto=format&fit=crop" },
  { id: "11", name: "HYROX Tokyo", city: "Tokyo", country: "Japan", date: "2026-08-22", venue: "Tokyo Big Sight", region: "Asia", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=600&q=70&auto=format&fit=crop" },
  { id: "12", name: "HYROX Madrid", city: "Madrid", country: "Spain", date: "2026-03-07", venue: "IFEMA Madrid", region: "Europe", registrationUrl: "https://hyrox.com", img: "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?w=600&q=70&auto=format&fit=crop" },
];

const REGIONS = ["All", "Asia", "Asia Pacific", "Europe", "Americas", "Middle East"];

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("All");
  const [savedEvents, setSavedEvents] = useState<Set<string>>(new Set());

  const filtered = EVENTS
    .filter((e) => {
      const q = search.toLowerCase();
      return (
        (region === "All" || e.region === region) &&
        (e.city.toLowerCase().includes(q) ||
          e.country.toLowerCase().includes(q) ||
          e.name.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const upcoming = filtered.filter((e) => new Date(e.date) > new Date());
  const past = filtered.filter((e) => new Date(e.date) <= new Date());

  function toggleSave(id: string) {
    setSavedEvents((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Globe className="w-8 h-8 text-[#FF4D00]" />
          Find a Hyrox Race
        </h1>
        <p className="text-white/50 mt-1">Browse upcoming events worldwide. Click to register.</p>
      </div>

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            placeholder="Search city or country…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/8 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF4D00]/60 text-sm"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-white/30 self-center" />
          {REGIONS.map((r) => (
            <button
              key={r}
              onClick={() => setRegion(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                region === r
                  ? "bg-[#FF4D00] border-[#FF4D00] text-white"
                  : "bg-white/5 border-white/10 text-white/60 hover:text-white"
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
          <h2 className="text-white font-bold text-lg mb-4">Upcoming Events ({upcoming.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {upcoming.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                saved={savedEvents.has(event.id)}
                onSave={() => toggleSave(event.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Past events */}
      {past.length > 0 && (
        <div>
          <h2 className="text-white/40 font-bold text-lg mb-4">Past Events</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 opacity-50">
            {past.map((event) => (
              <EventCard key={event.id} event={event} saved={false} onSave={() => {}} past />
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
        Dates are indicative. Always verify on hyrox.com before registering.
      </p>
    </div>
  );
}

function EventCard({ event, saved, onSave, past = false }: { event: HyroxEvent; saved: boolean; onSave: () => void; past?: boolean }) {
  const daysAway = differenceInDays(new Date(event.date), new Date());
  const isPast = daysAway < 0;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-[#FF4D00]/30 transition-all group">
      <div className="relative h-36 overflow-hidden">
        <img
          src={event.img}
          alt={event.city}
          className="w-full h-full object-cover opacity-70 group-hover:opacity-90 group-hover:scale-105 transition-all duration-500"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
        <div className="absolute top-3 right-3">
          <button
            onClick={onSave}
            className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-sm transition-all ${
              saved ? "bg-[#FF4D00] text-white" : "bg-black/40 text-white/60 hover:text-white"
            }`}
            title={saved ? "Unsave" : "Save event"}
          >
            {saved ? "★" : "☆"}
          </button>
        </div>
        {!isPast && daysAway <= 30 && (
          <div className="absolute top-3 left-3 bg-[#FF4D00] text-white text-xs font-bold px-2 py-0.5 rounded-full">
            {daysAway === 0 ? "TODAY" : `${daysAway}d away`}
          </div>
        )}
      </div>

      <div className="p-4">
        <h3 className="text-white font-black text-base mb-1">{event.name}</h3>
        <div className="flex items-center gap-1.5 text-white/50 text-sm mb-2">
          <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
          {event.venue}
        </div>
        <div className="flex items-center gap-1.5 text-white/50 text-sm mb-4">
          <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
          {format(new Date(event.date), "d MMMM yyyy")}
          {!isPast && <span className="text-white/30 ml-1">· {daysAway}d</span>}
        </div>

        {!past && (
          <a
            href={event.registrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full bg-[#FF4D00] hover:bg-[#e64400] text-white text-sm font-semibold py-2.5 rounded-xl transition-all"
          >
            Register
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
