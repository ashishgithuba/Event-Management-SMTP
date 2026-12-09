import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Loader2,
  Lock,
  Ticket,
} from 'lucide-react';
import { ApiError, apiRequest, uploadFile } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { LandingPageRenderer } from '../components/LandingPageRenderer';
import type { FormFieldConfig, PublicEventResponse } from '../types';

export function PublicEventPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === 'true';
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [data, setData] = useState<PublicEventResponse['event'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState('');

  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [fallbackEmail, setFallbackEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFoundErr('');
    apiRequest<PublicEventResponse>(
      `/api/public/events/${slug}${isPreview ? '?preview=true' : ''}`
    )
      .then((res) => {
        setData(res.event);
        const firstAvailable = res.event.ticketCategories.find((c) => c.remaining > 0);
        if (firstAvailable) {
          setSelectedCategoryId(firstAvailable.id);
        } else if (res.event.ticketCategories[0]) {
          setSelectedCategoryId(res.event.ticketCategories[0].id);
        }
      })
      .catch((err) => {
        setNotFoundErr(err instanceof Error ? err.message : 'Event not found.');
      })
      .finally(() => setLoading(false));
  }, [slug, isPreview]);

  const setFieldValue = (key: string, val: unknown) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleCheckboxToggle = (key: string, option: string) => {
    const current = Array.isArray(formValues[key]) ? (formValues[key] as string[]) : [];
    const exists = current.includes(option);
    const next = exists ? current.filter((o) => o !== option) : [...current, option];
    setFieldValue(key, next);
  };

  const handleParticipantFileUpload = async (fieldKey: string, file: File) => {
    setUploadingField(fieldKey);
    try {
      const res = await uploadFile('/api/upload/participant-file', file);
      setFieldValue(fieldKey, res.url);
      showToast(`Uploaded ${res.originalName}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'File upload failed', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const clientValidate = (fields: FormFieldConfig[]): Record<string, string> => {
    const errs: Record<string, string> = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRe = /^[+\d\s()-]{7,20}$/;

    for (const f of fields) {
      const raw = formValues[f.key];
      if (f.type === 'checkbox') {
        const arr = Array.isArray(raw) ? raw : [];
        if (f.required && arr.length === 0) {
          errs[f.key] = `${f.label} is required`;
        }
        continue;
      }

      const str = raw === undefined || raw === null ? '' : String(raw).trim();
      if (f.required && !str) {
        errs[f.key] = `${f.label} is required`;
        continue;
      }
      if (!str) continue;

      if (f.type === 'email' && !emailRe.test(str)) {
        errs[f.key] = `Please enter a valid email for ${f.label}`;
      } else if (f.type === 'phone' && !phoneRe.test(str)) {
        errs[f.key] = `Please enter a valid phone number for ${f.label}`;
      } else if (f.type === 'number') {
        const num = Number(str);
        if (Number.isNaN(num)) errs[f.key] = `${f.label} must be a number`;
        else if (f.min !== undefined && num < f.min)
          errs[f.key] = `${f.label} must be at least ${f.min}`;
        else if (f.max !== undefined && num > f.max)
          errs[f.key] = `${f.label} must be at most ${f.max}`;
      } else if (f.type === 'short_text' || f.type === 'long_text') {
        if (f.minLength !== undefined && str.length < f.minLength)
          errs[f.key] = `${f.label} must be at least ${f.minLength} characters`;
        if (f.maxLength !== undefined && str.length > f.maxLength)
          errs[f.key] = `${f.label} must be at most ${f.maxLength} characters`;
      }
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;

    setFormError('');
    if (!selectedCategoryId) {
      setFormError('Please select a ticket category.');
      return;
    }

    const clientErrs = clientValidate(data.formSchema);
    if (Object.keys(clientErrs).length > 0) {
      setFieldErrors(clientErrs);
      setFormError('Please fix the highlighted fields below.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ registration: { registrationCode: string } }>(
        `/api/public/events/${data.slug}/register`,
        {
          method: 'POST',
          body: JSON.stringify({
            ticketCategoryId: selectedCategoryId,
            formData: formValues,
            fallbackEmail: fallbackEmail.trim() || undefined,
          }),
        }
      );
      showToast('Registration confirmed!', 'success');
      navigate(`/event/${data.slug}/confirmation/${res.registration.registrationCode}`);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading event page...
      </div>
    );
  }

  if (!data || notFoundErr) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">
          {notFoundErr || 'This event could not be found or has not been published yet.'}
        </p>
      </div>
    );
  }

  const hasEmailField = data.formSchema.some((f) => f.type === 'email');
  const regOpen = data.registrationState.open;

  const registrationSlot = (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Free Registration</h2>
          <p className="text-sm text-slate-500">
            Select your pass and complete the registration form below.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700">
          <Ticket className="h-4 w-4" />
          {data.totalRemaining} / {data.maxCapacity} seats left
        </span>
      </div>

      {data.status === 'DRAFT' && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 font-medium">
          Preview Mode: Publish this event from your dashboard so visitors can submit registrations.
        </div>
      )}

      {!regOpen ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
          <Lock className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">Registrations Closed</h3>
          <p className="mt-1 text-sm text-slate-600">
            {data.registrationState.reason || 'Registrations are currently closed.'}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {formError}
            </div>
          )}

          {/* Ticket Category Picker */}
          <div className="space-y-2.5">
            <label className="block text-sm font-bold text-slate-800">
              1. Choose Free Ticket Category *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.ticketCategories.map((cat) => {
                const soldOut = cat.remaining <= 0;
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    disabled={soldOut}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`text-left rounded-2xl border p-4 transition ${
                      soldOut
                        ? 'border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed'
                        : active
                          ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                          : 'border-slate-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-sm">{cat.name}</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                        FREE
                      </span>
                    </div>
                    {cat.description && (
                      <p className="mt-1 text-xs text-slate-500">{cat.description}</p>
                    )}
                    <p
                      className={`mt-2 text-xs font-semibold ${
                        soldOut ? 'text-rose-600' : 'text-indigo-700'
                      }`}
                    >
                      {soldOut ? 'Sold Out' : `${cat.remaining} of ${cat.capacity} seats left`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Form Fields */}
          <div className="space-y-4">
            <p className="text-sm font-bold text-slate-800">2. Participant Details</p>

            {!hasEmailField && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Confirmation Email *
                </label>
                <input
                  type="email"
                  required
                  value={fallbackEmail}
                  onChange={(e) => setFallbackEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.formSchema.map((field) => {
                const err = fieldErrors[field.key];
                const isFullWidth =
                  field.type === 'long_text' ||
                  field.type === 'checkbox' ||
                  field.type === 'radio' ||
                  field.type === 'file';

                return (
                  <div key={field.id} className={isFullWidth ? 'sm:col-span-2' : ''}>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {field.label}
                      {field.required && <span className="text-rose-500 ml-1">*</span>}
                    </label>

                    {field.type === 'long_text' ? (
                      <textarea
                        rows={3}
                        value={String(formValues[field.key] || '')}
                        onChange={(e) => setFieldValue(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                          err
                            ? 'border-rose-400 focus:ring-rose-500/20'
                            : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                        }`}
                      />
                    ) : field.type === 'dropdown' ? (
                      <select
                        value={String(formValues[field.key] || '')}
                        onChange={(e) => setFieldValue(field.key, e.target.value)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white ${
                          err ? 'border-rose-400' : 'border-slate-300'
                        }`}
                      >
                        <option value="">Select an option...</option>
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'radio' ? (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {(field.options || []).map((opt) => (
                          <label
                            key={opt}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm cursor-pointer hover:bg-slate-50"
                          >
                            <input
                              type="radio"
                              name={field.key}
                              value={opt}
                              checked={formValues[field.key] === opt}
                              onChange={() => setFieldValue(field.key, opt)}
                              className="text-indigo-600"
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    ) : field.type === 'checkbox' ? (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {(field.options || []).map((opt) => {
                          const checked =
                            Array.isArray(formValues[field.key]) &&
                            (formValues[field.key] as string[]).includes(opt);
                          return (
                            <label
                              key={opt}
                              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm cursor-pointer hover:bg-slate-50"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleCheckboxToggle(field.key, opt)}
                                className="rounded text-indigo-600"
                              />
                              {opt}
                            </label>
                          );
                        })}
                      </div>
                    ) : field.type === 'file' ? (
                      <div className="rounded-xl border border-dashed border-slate-300 p-3.5 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
                          {uploadingField === field.key ? (
                            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                          ) : (
                            <FileUp className="h-4 w-4 text-indigo-600" />
                          )}
                          Choose File
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleParticipantFileUpload(field.key, file);
                            }}
                          />
                        </label>
                        {Boolean(formValues[field.key]) && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" />
                            File uploaded
                          </span>
                        )}
                      </div>
                    ) : (
                      <input
                        type={
                          field.type === 'email'
                            ? 'email'
                            : field.type === 'phone'
                              ? 'tel'
                              : field.type === 'number'
                                ? 'number'
                                : field.type === 'date'
                                  ? 'date'
                                  : 'text'
                        }
                        value={String(formValues[field.key] || '')}
                        onChange={(e) => setFieldValue(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        min={field.min}
                        max={field.max}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                          err
                            ? 'border-rose-400 focus:ring-rose-500/20'
                            : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                        }`}
                      />
                    )}

                    {field.helpText && !err && (
                      <p className="mt-1 text-xs text-slate-400">{field.helpText}</p>
                    )}
                    {err && <p className="mt-1 text-xs font-medium text-rose-600">{err}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-8 py-3.5 text-sm font-bold text-white shadow-md hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Complete Free Registration
          </button>
        </form>
      )}
    </div>
  );

  return (
    <LandingPageRenderer
      event={data}
      config={data.landingConfig}
      registrationSlot={registrationSlot}
    />
  );
}
