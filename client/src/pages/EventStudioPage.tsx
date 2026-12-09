import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardList,
  Copy,
  ExternalLink,
  Globe,
  LayoutTemplate,
  Loader2,
  Lock,
  Settings,
  Ticket,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { LandingPageBuilder } from '../components/builders/LandingPageBuilder';
import { FormBuilder } from '../components/builders/FormBuilder';
import { TicketsBuilder } from '../components/builders/TicketsBuilder';
import { ParticipantsManager } from '../components/builders/ParticipantsManager';
import { EventDetailsEditor } from '../components/builders/EventDetailsEditor';
import type { EventDetail, EventStatus } from '../types';

type StudioTab = 'participants' | 'landing' | 'form' | 'tickets' | 'settings';

export function EventStudioPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialTab = (searchParams.get('tab') as StudioTab) || 'landing';
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<{ event: EventDetail }>(`/api/events/${id}`)
      .then((res) => setEvent(res.event))
      .catch((err) => showToast(err.message || 'Event not found', 'error'))
      .finally(() => setLoading(false));
  }, [id, showToast]);

  const switchTab = (tab: StudioTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleStatusChange = async (nextStatus: EventStatus) => {
    if (!event) return;
    setStatusLoading(true);
    try {
      const res = await apiRequest<{ event: { status: EventStatus } }>(
        `/api/events/${event.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      setEvent({ ...event, status: res.event.status });
      showToast(`Event status updated to ${res.event.status}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const copyPublicUrl = () => {
    if (!event) return;
    const url = `${window.location.origin}/event/${event.slug}`;
    navigator.clipboard.writeText(url);
    showToast('Public event URL copied!', 'success');
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading Event Studio...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900">Event not found</h2>
        <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-indigo-600">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'landing', label: 'Landing Page Builder', icon: <LayoutTemplate className="h-4 w-4" /> },
    { id: 'form', label: 'Registration Form', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'tickets', label: 'Ticket Categories', icon: <Ticket className="h-4 w-4" /> },
    {
      id: 'participants',
      label: `Participants (${event.registrationsCount})`,
      icon: <Users className="h-4 w-4" />,
    },
    { id: 'settings', label: 'Details & Actions', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Studio Top Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Events
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  event.status === 'PUBLISHED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : event.status === 'DRAFT'
                      ? 'bg-slate-100 text-slate-700'
                      : event.status === 'CLOSED'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                }`}
              >
                {event.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono">/event/{event.slug}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyPublicUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Link
            </button>

            <a
              href={`/event/${event.slug}${event.status === 'DRAFT' ? '?preview=true' : ''}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {event.status === 'DRAFT' ? 'Preview Page' : 'Open Public Page'}
            </a>

            {event.status !== 'PUBLISHED' && event.status !== 'TAKEDOWN' && (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange('PUBLISHED')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
              >
                {statusLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Globe className="h-3.5 w-3.5" />
                )}
                Publish Event
              </button>
            )}

            {event.status === 'PUBLISHED' && (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange('DRAFT')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <Lock className="h-3.5 w-3.5" />
                Unpublish (Draft)
              </button>
            )}
          </div>
        </div>

        {/* Studio Navigation Tabs */}
        <div className="mt-5 flex overflow-x-auto gap-1.5 border-t border-slate-100 pt-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => switchTab(t.id)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === t.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Body */}
      {activeTab === 'landing' && (
        <LandingPageBuilder
          event={event}
          onUpdated={(landingConfig, mediaUpdate) =>
            setEvent((prev) =>
              prev
                ? {
                    ...prev,
                    landingConfig,
                    bannerUrl: mediaUpdate?.bannerUrl !== undefined ? mediaUpdate.bannerUrl : prev.bannerUrl,
                    logoUrl: mediaUpdate?.logoUrl !== undefined ? mediaUpdate.logoUrl : prev.logoUrl,
                  }
                : prev
            )
          }
        />
      )}

      {activeTab === 'form' && (
        <FormBuilder
          event={event}
          onUpdated={(formSchema) =>
            setEvent((prev) => (prev ? { ...prev, formSchema } : prev))
          }
        />
      )}

      {activeTab === 'tickets' && (
        <TicketsBuilder
          event={event}
          onUpdated={(payload) =>
            setEvent((prev) =>
              prev
                ? {
                    ...prev,
                    maxCapacity: payload.maxCapacity,
                    regStartDate: payload.regStartDate,
                    regEndDate: payload.regEndDate,
                    ticketCategories: payload.categories,
                  }
                : prev
            )
          }
        />
      )}

      {activeTab === 'participants' && <ParticipantsManager event={event} />}

      {activeTab === 'settings' && (
        <EventDetailsEditor
          event={event}
          onUpdated={(updated) =>
            setEvent((prev) => (prev ? { ...prev, ...updated } : prev))
          }
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
