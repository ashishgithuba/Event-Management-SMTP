import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Loader2, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { EventDetail, EventMode, EventStatus } from '../../types';

interface EventDetailsEditorProps {
  event: EventDetail;
  onUpdated: (updated: Partial<EventDetail>) => void;
  onStatusChange: (status: EventStatus) => Promise<void>;
}

export function EventDetailsEditor({
  event,
  onUpdated,
  onStatusChange,
}: EventDetailsEditorProps) {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState(event.title);
  const [slug, setSlug] = useState(event.slug);
  const [category, setCategory] = useState(event.category);
  const [description, setDescription] = useState(event.description);
  const [eventDate, setEventDate] = useState(event.eventDate.slice(0, 10));
  const [startTime, setStartTime] = useState(event.startTime);
  const [endTime, setEndTime] = useState(event.endTime);
  const [mode, setMode] = useState<EventMode>(event.mode);
  const [venue, setVenue] = useState(event.venue || '');
  const [meetingLink, setMeetingLink] = useState(event.meetingLink || '');
  const [organizerName, setOrganizerName] = useState(event.organizerName);
  const [contactEmail, setContactEmail] = useState(event.contactEmail);
  const [contactPhone, setContactPhone] = useState(event.contactPhone);
  const [promoVideoUrl, setPromoVideoUrl] = useState(event.promoVideoUrl || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ event: EventDetail }>(`/api/events/${event.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim(),
          category,
          description: description.trim(),
          eventDate,
          startTime: startTime.trim(),
          endTime: endTime.trim(),
          mode,
          venue: venue.trim() || null,
          meetingLink: meetingLink.trim() || null,
          organizerName: organizerName.trim(),
          contactEmail: contactEmail.trim(),
          contactPhone: contactPhone.trim(),
          promoVideoUrl: promoVideoUrl.trim() || null,
        }),
      });
      onUpdated(res.event);
      showToast('Event details updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update event details', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete "${event.title}" and all its registrations?`
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      await apiRequest(`/api/events/${event.id}`, { method: 'DELETE' });
      showToast('Event deleted.', 'info');
      navigate('/dashboard');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete event', 'error');
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900">Edit Event Details</h2>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Event Name</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Public Slug</label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as EventMode)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="OFFLINE">In-Person (Offline)</option>
              <option value="ONLINE">Online</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
            <input
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Start Time</label>
              <input
                type="text"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">End Time</label>
              <input
                type="text"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Venue</label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Meeting Link</label>
            <input
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Organizer Name</label>
            <input
              type="text"
              required
              value={organizerName}
              onChange={(e) => setOrganizerName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Contact Email</label>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Contact Phone</label>
            <input
              type="tel"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Promo Video URL</label>
            <input
              type="url"
              value={promoVideoUrl}
              onChange={(e) => setPromoVideoUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </form>

      {/* Event Lifecycle Actions */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-6 space-y-4">
        <div className="flex items-center gap-2 text-rose-800">
          <AlertTriangle className="h-5 w-5" />
          <h3 className="text-base font-bold">Event Lifecycle & Danger Zone</h3>
        </div>
        <div className="flex flex-wrap gap-3">
          {event.status !== 'CLOSED' && event.status !== 'CANCELLED' && (
            <button
              type="button"
              onClick={() => onStatusChange('CLOSED')}
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              Close Registrations
            </button>
          )}
          {event.status !== 'CANCELLED' && (
            <button
              type="button"
              onClick={() => onStatusChange('CANCELLED')}
              className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              Cancel Event
            </button>
          )}
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Delete Event Permanently
          </button>
        </div>
      </div>
    </div>
  );
}
