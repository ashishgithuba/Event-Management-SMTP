import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Globe,
  LayoutTemplate,
  MapPin,
  QrCode,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface PublicEventCard {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  mode: string;
  venue: string | null;
  bannerUrl: string | null;
  organizationName: string;
  organizationLogoUrl: string | null;
  registrationsCount: number;
  seatsRemaining: number;
}

export function HomePage() {
  const { org } = useAuth();
  const [events, setEvents] = useState<PublicEventCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  useEffect(() => {
    apiRequest<{ events: PublicEventCard[] }>('/api/public/events')
      .then((res) => setEvents(res.events))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = ['ALL', ...Array.from(new Set(events.map((e) => e.category)))];

  const filteredEvents = events.filter((ev) => {
    const matchesCategory = categoryFilter === 'ALL' || ev.category === categoryFilter;
    const matchesSearch =
      !search.trim() ||
      ev.title.toLowerCase().includes(search.toLowerCase()) ||
      ev.organizationName.toLowerCase().includes(search.toLowerCase()) ||
      (ev.venue || '').toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.28),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-semibold text-indigo-200 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              No-Code Event Landing Pages & Free Registration Platform
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-tight">
              Launch stunning event pages & collect registrations in minutes.
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-2xl">
              Built for colleges, tech communities, and organizations. Customize sections, build dynamic registration forms, manage free ticket categories, and issue instant QR passes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {org ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-400 transition"
                >
                  Open Organization Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-400 transition"
                  >
                    Create Organization Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-6 py-3.5 text-sm font-semibold text-white hover:bg-slate-800 transition"
                  >
                    Organizer Login
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/10 pt-8">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-indigo-500/20 p-2.5 text-indigo-300">
                <LayoutTemplate className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Visual Page Builder</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  3 templates, drag-and-drop sections, custom fonts & live preview.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-sky-500/20 p-2.5 text-sky-300">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Dynamic Form & Tickets</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Custom fields, validation rules, capacity caps & CSV export.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-emerald-500/20 p-2.5 text-emerald-300">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Instant QR Tickets</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Free passes with unique IDs, email confirmation & downloadable QR.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Events Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Upcoming Public Events</h2>
            <p className="text-sm text-slate-500 mt-1">
              Open any event landing page below to explore and register for free.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events or organizers..."
                className="w-full sm:w-64 rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Calendar className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No published events match your filter</h3>
            <p className="mt-1 text-sm text-slate-500">
              Sign up as an organization to create and publish your first event!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((ev) => (
              <Link
                key={ev.id}
                to={`/event/${ev.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md hover:border-indigo-200 transition"
              >
                <div className="relative h-44 bg-gradient-to-r from-indigo-600 to-sky-500 overflow-hidden">
                  {ev.bannerUrl ? (
                    <img
                      src={ev.bannerUrl}
                      alt={ev.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-white/80 font-bold text-xl px-6 text-center">
                      {ev.title}
                    </div>
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm">
                    {ev.category}
                  </span>
                  <span className="absolute top-3 right-3 rounded-full bg-emerald-500/95 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
                    {ev.seatsRemaining > 0 ? `${ev.seatsRemaining} seats left` : 'Full'}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 mb-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(ev.eventDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}{' '}
                    · {ev.startTime}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition line-clamp-1">
                    {ev.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1">
                    {ev.description}
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5 truncate max-w-[60%]">
                      {ev.mode === 'ONLINE' ? (
                        <Globe className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                      )}
                      <span className="truncate">{ev.venue || ev.mode}</span>
                    </span>
                    <span className="font-semibold text-slate-700 truncate max-w-[38%]">
                      by {ev.organizationName}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
