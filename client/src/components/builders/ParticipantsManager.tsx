import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  Eye,
  FileText,
  Loader2,
  Search,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { EventDetail, EventParticipantsResponse, ParticipantRecord } from '../../types';

interface ParticipantsManagerProps {
  event: EventDetail;
}

export function ParticipantsManager({ event }: ParticipantsManagerProps) {
  const { showToast } = useToast();
  const [data, setData] = useState<EventParticipantsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selected, setSelected] = useState<ParticipantRecord | null>(null);

  const loadParticipants = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (categoryFilter) params.set('ticketCategoryId', categoryFilter);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);

      const res = await apiRequest<EventParticipantsResponse>(
        `/api/events/${event.id}/participants?${params.toString()}`
      );
      setData(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load participants', 'error');
    } finally {
      setLoading(false);
    }
  }, [event.id, search, categoryFilter, dateFrom, dateTo, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadParticipants();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadParticipants]);

  const handleExportCsv = () => {
    window.open(`/api/events/${event.id}/participants/export`, '_blank');
  };

  const chartPoints = data?.stats.registrationsOverTime || [];
  const maxChartCount = Math.max(1, ...chartPoints.map((p) => p.count));

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>TOTAL REGISTRATIONS</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {data?.stats.totalRegistrations ?? event.registrationsCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>SEATS REMAINING</span>
            <Ticket className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {data?.stats.seatsRemaining ?? 0}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            out of {data?.stats.totalCapacity ?? 0} total seats
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">TICKET BREAKDOWN</span>
          <div className="mt-2 space-y-1.5">
            {(data?.stats.perCategory || []).map((cat) => (
              <div key={cat.id} className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 truncate">{cat.name}</span>
                <span className="font-semibold text-indigo-700">
                  {cat.registered} / {cat.capacity}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bonus: Registrations Over Time Chart */}
      {chartPoints.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Registrations Over Time</h3>
          </div>
          <div className="flex items-end gap-3 h-36 pt-4 overflow-x-auto">
            {chartPoints.map((pt) => {
              const heightPct = Math.max(12, Math.round((pt.count / maxChartCount) * 100));
              return (
                <div key={pt.date} className="flex flex-col items-center min-w-[56px] flex-1 max-w-[80px] h-full justify-end">
                  <span className="text-[11px] font-bold text-indigo-700 mb-1">{pt.count}</span>
                  <div
                    className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-indigo-600 to-sky-400 transition-all"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="mt-1.5 text-[10px] text-slate-500 whitespace-nowrap">
                    {pt.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search, Filter & Export Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">Registered Participants</h3>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition shadow-sm"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, ID..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="">All Ticket Categories</option>
            {event.ticketCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Filter from date"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Filter to date"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Loading participants...
          </div>
        ) : !data?.participants.length ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No participants found matching your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reg ID</th>
                  <th className="px-4 py-3">Participant</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.participants.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                      {p.registrationCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{p.participantName}</p>
                      <p className="text-xs text-slate-500">{p.participantEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {p.participantPhone || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {p.ticketCategoryName}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Participant Full Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-indigo-600">
                  {selected.registrationCode}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {selected.participantName}
                </h3>
                <p className="text-xs text-slate-500">
                  {selected.ticketCategoryName} · Registered{' '}
                  {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {(data?.formSchema || []).map((field) => {
                const rawVal = selected.formData[field.key];
                const displayVal = Array.isArray(rawVal)
                  ? rawVal.join(', ')
                  : rawVal !== undefined && rawVal !== null && rawVal !== ''
                    ? String(rawVal)
                    : '—';

                return (
                  <div key={field.id} className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {field.label}
                    </p>
                    {field.type === 'file' && displayVal.startsWith('/uploads/') ? (
                      <a
                        href={displayVal}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Open Uploaded File
                      </a>
                    ) : (
                      <p className="mt-0.5 text-sm font-medium text-slate-800">{displayVal}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
