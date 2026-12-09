import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Calendar,
  CalendarCheck,
  Copy,
  ExternalLink,
  MapPin,
  Plus,
  Settings,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { DashboardData, EventSummary } from '../types';

const STATUS_BADGES: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-amber-50 text-amber-700 border-amber-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  TAKEDOWN: 'bg-rose-100 text-rose-800 border-rose-300',
};

export function DashboardPage() {
  const { org } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    apiRequest<DashboardData>('/api/dashboard')
      .then(setData)
      .catch((err) => showToast(err.message || 'Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const copyPublicLink = (slug: string) => {
    const url = `${window.location.origin}/event/${slug}`;
    navigator.clipboard.writeText(url);
    showToast('Public event link copied to clipboard!', 'success');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const eventsList: EventSummary[] =
    tab === 'upcoming' ? data?.upcomingEvents || [] : data?.pastEvents || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          {org?.logoUrl ? (
            <img
              src={org.logoUrl}
              alt={org.name}
              className="h-14 w-14 rounded-2xl object-cover border border-slate-200"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white">
              {org?.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{org?.name}</h1>
            <p className="text-sm text-slate-500">
              {org?.description || org?.email}
            </p>
          </div>
        </div>
        <Link
          to="/dashboard/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
        >
          <Plus className="h-4 w-4" />
          Create New Event
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Events Created</span>
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <Calendar className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {data?.stats.totalEvents ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Active (Published) Events</span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {data?.stats.activeEvents ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Registrations</span>
            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {data?.stats.totalRegistrations ?? 0}
          </p>
        </div>
      </div>

      {/* Main Content Split: Events + Recent Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Events List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
              <button
                onClick={() => setTab('upcoming')}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  tab === 'upcoming'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Upcoming ({data?.upcomingEvents.length ?? 0})
              </button>
              <button
                onClick={() => setTab('past')}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  tab === 'past'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Past ({data?.pastEvents.length ?? 0})
              </button>
            </div>
          </div>

          {eventsList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <CalendarCheck className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No {tab} events yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {tab === 'upcoming'
                  ? 'Create an event to customize its landing page and start collecting registrations.'
                  : 'Events whose date has passed will appear here.'}
              </p>
              {tab === 'upcoming' && (
                <Link
                  to="/dashboard/events/new"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  Create Event
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {eventsList.map((ev) => {
                const pct =
                  ev.totalCapacity > 0
                    ? Math.min(100, Math.round((ev.registrationsCount / ev.totalCapacity) * 100))
                    : 0;
                return (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-200 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              STATUS_BADGES[ev.status] || STATUS_BADGES.DRAFT
                            }`}
                          >
                            {ev.status}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                            {ev.category}
                          </span>
                        </div>
                        <Link
                          to={`/dashboard/events/${ev.id}`}
                          className="block text-lg font-bold text-slate-900 hover:text-indigo-600 transition"
                        >
                          {ev.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(ev.eventDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}{' '}
                            · {ev.startTime} - {ev.endTime}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {ev.venue || ev.mode}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ev.status === 'PUBLISHED' && (
                          <>
                            <button
                              onClick={() => copyPublicLink(ev.slug)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              title="Copy public link"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              Copy URL
                            </button>
                            <Link
                              to={`/event/${ev.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Live Page
                            </Link>
                          </>
                        )}
                        <Link
                          to={`/dashboard/events/${ev.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 transition"
                        >
                          <Settings className="h-3.5 w-3.5" />
                          Manage & Build
                        </Link>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-600">
                          Registrations: <strong>{ev.registrationsCount}</strong> / {ev.totalCapacity}
                        </span>
                        <span className="text-slate-500">{pct}% filled</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Registrations Feed */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Recent Registrations</h2>
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
            {!data?.recentRegistrations.length ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No registrations collected yet. Publish an event and share its public link!
              </div>
            ) : (
              data.recentRegistrations.map((reg) => (
                <Link
                  key={reg.id}
                  to={`/dashboard/events/${reg.eventId}?tab=participants`}
                  className="block p-4 hover:bg-slate-50 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {reg.participantName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{reg.participantEmail}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {reg.ticketCategoryName}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate max-w-[170px]">{reg.eventTitle}</span>
                    <span>{new Date(reg.createdAt).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
