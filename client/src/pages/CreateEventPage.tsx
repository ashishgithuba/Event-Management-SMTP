import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Loader2, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ImageUploader } from '../components/ImageUploader';
import type { EventMode } from '../types';

const CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Seminar',
  'Cultural',
  'Networking',
  'Sports',
  'Other',
];

export function CreateEventPage() {
  const { org } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Basic Details
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Conference');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('04:00 PM');

  // Step 2: Mode, Venue & Contact
  const [mode, setMode] = useState<EventMode>('OFFLINE');
  const [venue, setVenue] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [organizerName, setOrganizerName] = useState(org?.name || '');
  const [contactEmail, setContactEmail] = useState(org?.email || '');
  const [contactPhone, setContactPhone] = useState(org?.phone || '');

  // Step 3: Media & Capacity
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(org?.logoUrl || null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [promoVideoUrl, setPromoVideoUrl] = useState('');
  const [maxCapacity, setMaxCapacity] = useState('150');

  const autoSlug = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

  const validateStep1 = () => {
    if (title.trim().length < 3) return 'Event name must be at least 3 characters.';
    if (description.trim().length < 10) return 'Description must be at least 10 characters.';
    if (!eventDate) return 'Please choose an event date.';
    if (!startTime.trim() || !endTime.trim()) return 'Start and end time are required.';
    return '';
  };

  const validateStep2 = () => {
    if ((mode === 'OFFLINE' || mode === 'HYBRID') && !venue.trim()) {
      return 'Venue/location is required for offline or hybrid events.';
    }
    if (!organizerName.trim() || !contactEmail.trim() || !contactPhone.trim()) {
      return 'Organizer name, contact email, and contact phone are required.';
    }
    return '';
  };

  const handleNext = () => {
    setError('');
    if (step === 1) {
      const err = validateStep1();
      if (err) {
        setError(err);
        return;
      }
    }
    if (step === 2) {
      const err = validateStep2();
      if (err) {
        setError(err);
        return;
      }
    }
    setStep((s) => s + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ event: { id: string } }>('/api/events', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim() || undefined,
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
          bannerUrl,
          logoUrl,
          galleryUrls,
          promoVideoUrl: promoVideoUrl.trim() || null,
          maxCapacity: maxCapacity ? Number(maxCapacity) : null,
        }),
      });
      showToast('Event draft created! Customize your landing page & registration form next.', 'success');
      navigate(`/dashboard/events/${res.event.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
          <p className="text-sm text-slate-500 mt-1">
            Step {step} of 3 — {step === 1 ? 'Event Basics' : step === 2 ? 'Location & Contact' : 'Media & Capacity'}
          </p>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-3 gap-2 mb-8">
          {[
            { num: 1, label: 'Basic Info' },
            { num: 2, label: 'Venue & Contact' },
            { num: 3, label: 'Media & Seats' },
          ].map((item) => (
            <div
              key={item.num}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                step === item.num
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : step > item.num
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                  step > item.num
                    ? 'bg-emerald-600 text-white'
                    : step === item.num
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                }`}
              >
                {step > item.num ? <Check className="h-3 w-3" /> : item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {step === 1 && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Event Name *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!slug) setSlug(autoSlug(e.target.value));
                  }}
                  placeholder="TechFest 2027"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Public URL Slug
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                    <span className="bg-slate-50 px-3 py-2.5 text-xs text-slate-500 border-r border-slate-300">
                      /event/
                    </span>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(autoSlug(e.target.value))}
                      placeholder="techfest-2027"
                      className="w-full px-3 py-2.5 text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your event agenda, audience, and key takeaways..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Start Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    placeholder="09:30 AM"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    End Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    placeholder="05:00 PM"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Event Format *
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['OFFLINE', 'ONLINE', 'HYBRID'] as EventMode[]).map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setMode(m)}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                        mode === m
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m === 'OFFLINE' ? 'In-Person' : m === 'ONLINE' ? 'Online' : 'Hybrid'}
                    </button>
                  ))}
                </div>
              </div>

              {(mode === 'OFFLINE' || mode === 'HYBRID') && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Venue / Location *
                  </label>
                  <input
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Convention Hall B, Main Campus, Bengaluru"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              {(mode === 'ONLINE' || mode === 'HYBRID') && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Meeting / Stream Link
                  </label>
                  <input
                    type="url"
                    value={meetingLink}
                    onChange={(e) => setMeetingLink(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Organizer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={organizerName}
                    onChange={(e) => setOrganizerName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Contact Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Contact Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <ImageUploader
                label="Event Banner Image"
                value={bannerUrl}
                onChange={setBannerUrl}
                aspect="banner"
                hint="Recommended 1200x480px (JPG, PNG, WebP)"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <ImageUploader
                  label="Event Logo"
                  value={logoUrl}
                  onChange={setLogoUrl}
                  aspect="square"
                />

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Maximum Registration Limit
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={maxCapacity}
                      onChange={(e) => setMaxCapacity(e.target.value)}
                      placeholder="e.g. 200 (leave blank for sum of tickets)"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Promotional Video URL (Bonus)
                    </label>
                    <input
                      type="url"
                      value={promoVideoUrl}
                      onChange={(e) => setPromoVideoUrl(e.target.value)}
                      placeholder="https://youtube.com/watch?v=..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Bonus Gallery Images */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Gallery Images (Bonus — Optional)
                </label>
                <div className="flex flex-wrap gap-3 items-center">
                  {galleryUrls.map((url, idx) => (
                    <div key={idx} className="relative h-24 w-24 rounded-xl overflow-hidden border border-slate-200">
                      <img src={url} alt={`Gallery ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 rounded-md bg-rose-600 p-1 text-white"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {galleryUrls.length < 4 && (
                    <ImageUploader
                      label=""
                      value={null}
                      onChange={(url) => {
                        if (url) setGalleryUrls((prev) => [...prev, url]);
                      }}
                      aspect="square"
                      hint="Add photo"
                    />
                  )}
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-between pt-6 border-t border-slate-100">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Next Step
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Event & Open Studio
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
