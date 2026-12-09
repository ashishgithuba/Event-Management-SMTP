import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  LogOut,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';

interface AdminOverviewData {
  stats: {
    totalOrganizations: number;
    activeOrganizations: number;
    totalEvents: number;
    publishedEvents: number;
    totalRegistrations: number;
  };
  organizations: Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    isActive: boolean;
    eventsCount: number;
    createdAt: string;
  }>;
  events: Array<{
    id: string;
    title: string;
    slug: string;
    category: string;
    eventDate: string;
    status: string;
    takedownReason: string | null;
    organizationName: string;
    registrationsCount: number;
  }>;
}

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<AdminOverviewData>('/api/admin/overview');
      setData(res);
    } catch {
      navigate('/admin/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleOrg = async (id: string) => {
    try {
      const res = await apiRequest<{ organization: { isActive: boolean; name: string } }>(
        `/api/admin/organizations/${id}/toggle-active`,
        { method: 'PATCH' }
      );
      showToast(
        `${res.organization.name} is now ${res.organization.isActive ? 'Active' : 'Deactivated'}.`,
        'info'
      );
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const toggleTakedown = async (id: string, currentlyTakenDown: boolean) => {
    const reason = currentlyTakenDown
      ? undefined
      : window.prompt('Enter reason for taking down this event:', 'Reported / Policy violation') ||
        'Policy violation';
    try {
      await apiRequest(`/api/admin/events/${id}/takedown`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: currentlyTakenDown ? 'restore' : 'takedown',
          reason,
        }),
      });
      showToast(currentlyTakenDown ? 'Event restored to Draft.' : 'Event taken down.', 'info');
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handleLogout = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST' });
    navigate('/admin/login');
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading Admin Console...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between rounded-2xl bg-slate-900 p-6 text-white">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-indigo-400" />
          <div>
            <h1 className="text-2xl font-bold">Platform Admin Console</h1>
            <p className="text-xs text-slate-400">
              Monitor organizations, events, and platform-wide registrations.
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold hover:bg-slate-700"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>

      {/* Platform KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>ORGANIZATIONS</span>
            <Building2 className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {data?.stats.totalOrganizations ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {data?.stats.activeOrganizations ?? 0} active
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>ALL EVENTS</span>
            <Calendar className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {data?.stats.totalEvents ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {data?.stats.publishedEvents ?? 0} published
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>TOTAL REGISTRATIONS</span>
            <Users className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {data?.stats.totalRegistrations ?? 0}
          </p>
        </div>
      </div>

      {/* Organizations Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Organizations</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Events</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.organizations.map((org) => (
                <tr key={org.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{org.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {org.email} · {org.phone}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{org.eventsCount}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        org.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {org.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleOrg(org.id)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold border ${
                        org.isActive
                          ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {org.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Events Moderation Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">All Platform Events</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Organizer</th>
                <th className="px-4 py-3">Registrations</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.events.map((ev) => {
                const isTakenDown = ev.status === 'TAKEDOWN';
                return (
                  <tr key={ev.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{ev.title}</p>
                      <p className="text-xs font-mono text-slate-400">/event/{ev.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{ev.organizationName}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{ev.registrationsCount}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isTakenDown
                            ? 'bg-rose-100 text-rose-800'
                            : ev.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => toggleTakedown(ev.id, isTakenDown)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold border ${
                          isTakenDown
                            ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            : 'border-rose-200 text-rose-700 hover:bg-rose-50'
                        }`}
                      >
                        {isTakenDown ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Restore
                          </>
                        ) : (
                          <>
                            <Ban className="h-3.5 w-3.5" /> Take Down
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
