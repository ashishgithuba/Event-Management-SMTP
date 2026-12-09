import { useState } from 'react';
import { Loader2, Plus, Save, Ticket, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { EventDetail, TicketCategory } from '../../types';

interface TicketsBuilderProps {
  event: EventDetail;
  onUpdated: (payload: {
    maxCapacity: number | null;
    regStartDate: string | null;
    regEndDate: string | null;
    categories: TicketCategory[];
  }) => void;
}

interface EditableCategory {
  id?: string;
  name: string;
  description: string;
  capacity: number;
  registered: number;
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 16);
}

export function TicketsBuilder({ event, onUpdated }: TicketsBuilderProps) {
  const { showToast } = useToast();
  const [maxCapacity, setMaxCapacity] = useState<string>(
    event.maxCapacity !== null ? String(event.maxCapacity) : ''
  );
  const [regStartDate, setRegStartDate] = useState<string>(toDateInputValue(event.regStartDate));
  const [regEndDate, setRegEndDate] = useState<string>(toDateInputValue(event.regEndDate));
  const [categories, setCategories] = useState<EditableCategory[]>(
    event.ticketCategories.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description || '',
      capacity: c.capacity,
      registered: c.registered,
    }))
  );
  const [saving, setSaving] = useState(false);

  const addCategory = () => {
    setCategories((prev) => [
      ...prev,
      { name: 'Student Pass', description: 'Free pass for students', capacity: 50, registered: 0 },
    ]);
  };

  const updateCategory = (idx: number, patch: Partial<EditableCategory>) => {
    setCategories((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const removeCategory = (idx: number) => {
    const target = categories[idx];
    if (target.registered > 0) {
      showToast(
        `Cannot remove "${target.name}" because ${target.registered} participant(s) already registered with it.`,
        'error'
      );
      return;
    }
    if (categories.length <= 1) {
      showToast('At least one ticket category is required.', 'error');
      return;
    }
    setCategories((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiRequest<{
        maxCapacity: number | null;
        regStartDate: string | null;
        regEndDate: string | null;
        categories: TicketCategory[];
      }>(`/api/events/${event.id}/tickets`, {
        method: 'PUT',
        body: JSON.stringify({
          maxCapacity: maxCapacity ? Number(maxCapacity) : null,
          regStartDate: regStartDate ? new Date(regStartDate).toISOString() : null,
          regEndDate: regEndDate ? new Date(regEndDate).toISOString() : null,
          categories: categories.map((c, idx) => ({
            id: c.id,
            name: c.name.trim(),
            description: c.description.trim() || null,
            capacity: Number(c.capacity),
            sortOrder: idx,
          })),
        }),
      });
      setCategories(
        res.categories.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description || '',
          capacity: c.capacity,
          registered: c.registered,
        }))
      );
      onUpdated(res);
      showToast('Ticket categories and capacity settings saved!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save ticket categories', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Ticket Categories & Capacity</h2>
          <p className="text-xs text-slate-500">
            All registrations are free. Control who registers, seat limits, and registration dates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            Add Ticket Category
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Tickets
          </button>
        </div>
      </div>

      {/* Registration Window & Overall Cap */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Overall Event Max Limit (Optional)
          </label>
          <input
            type="number"
            min={1}
            value={maxCapacity}
            onChange={(e) => setMaxCapacity(e.target.value)}
            placeholder="Sum of categories if blank"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Registration Start Date
          </label>
          <input
            type="datetime-local"
            value={regStartDate}
            onChange={(e) => setRegStartDate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Registration End Date
          </label>
          <input
            type="datetime-local"
            value={regEndDate}
            onChange={(e) => setRegEndDate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Categories List */}
      <div className="space-y-3">
        {categories.map((cat, idx) => (
          <div
            key={cat.id || idx}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-indigo-600" />
                <span className="font-bold text-slate-900">{cat.name || 'New Category'}</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Free
                </span>
                <span className="text-xs text-slate-500">
                  ({cat.registered} registered / {Math.max(0, cat.capacity - cat.registered)} remaining)
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeCategory(idx)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={cat.name}
                  onChange={(e) => updateCategory(idx, { name: e.target.value })}
                  placeholder="e.g. General, Student Pass, VIP"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Seat Capacity *
                </label>
                <input
                  type="number"
                  min={Math.max(1, cat.registered)}
                  value={cat.capacity}
                  onChange={(e) => updateCategory(idx, { capacity: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={cat.description}
                  onChange={(e) => updateCategory(idx, { description: e.target.value })}
                  placeholder="Who is this pass for?"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
