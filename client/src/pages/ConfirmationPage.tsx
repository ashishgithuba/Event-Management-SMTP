import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  MapPin,
  Printer,
  Ticket,
} from 'lucide-react';
import { apiRequest } from '../lib/api';

interface ConfirmationPayload {
  registration: {
    id: string;
    registrationCode: string;
    participantName: string;
    participantEmail: string;
    participantPhone: string | null;
    ticketCategoryName: string;
    qrDataUrl: string | null;
    emailStatus: string;
    emailPreviewUrl: string | null;
    createdAt: string;
    event: {
      title: string;
      slug: string;
      eventDate: string;
      startTime: string;
      endTime: string;
      mode: string;
      venue: string | null;
      meetingLink: string | null;
      organizerName: string;
      contactEmail: string;
    };
  };
}

export function ConfirmationPage() {
  const { code } = useParams<{ slug: string; code: string }>();
  const [data, setData] = useState<ConfirmationPayload['registration'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!code) return;
    apiRequest<ConfirmationPayload>(`/api/public/registrations/${code}`)
      .then((res) => setData(res.registration))
      .catch((err) => setError(err instanceof Error ? err.message : 'Ticket not found'))
      .finally(() => setLoading(false));
  }, [code]);

  const downloadTicketCard = () => {
    if (!data?.qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 720, 400);

    ctx.fillStyle = '#4f46e5';
    ctx.fillRect(0, 0, 720, 88);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(data.event.title.slice(0, 38), 32, 48);
    ctx.font = '15px sans-serif';
    ctx.fillText(`Official Event Pass · ${data.ticketCategoryName}`, 32, 72);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(data.participantName, 32, 148);

    ctx.fillStyle = '#475569';
    ctx.font = '16px sans-serif';
    ctx.fillText(data.participantEmail, 32, 178);
    ctx.fillText(
      `Date: ${new Date(data.event.eventDate).toLocaleDateString()} (${data.event.startTime})`,
      32,
      222
    );
    ctx.fillText(`Venue: ${(data.event.venue || data.event.mode).slice(0, 42)}`, 32, 252);

    ctx.fillStyle = '#4f46e5';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`ID: ${data.registrationCode}`, 32, 315);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 500, 130, 180, 180);
      const link = document.createElement('a');
      link.download = `ticket-${data.registrationCode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = data.qrDataUrl;
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading your ticket...
      </div>
    );
  }

  if (!data || error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Ticket Not Found</h1>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-lg">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-8 text-white text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 mb-3" />
          <h1 className="text-2xl sm:text-3xl font-extrabold">Registration Confirmed!</h1>
          <p className="mt-1 text-sm text-emerald-50">
            Your free spot for <strong>{data.event.title}</strong> is reserved.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Email status notice */}
          <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-xs text-indigo-900">
            <Mail className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {data.emailStatus === 'SENT'
                  ? `Confirmation email sent to ${data.participantEmail}`
                  : `Confirmation logged for ${data.participantEmail} (Sandbox mode)`}
              </p>
              {data.emailPreviewUrl && (
                <a
                  href={data.emailPreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold mt-1 inline-block"
                >
                  Open Email Preview
                </a>
              )}
            </div>
          </div>

          {/* Ticket Pass Card */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6">
            <div className="space-y-2.5 text-center sm:text-left">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Registration ID
                </span>
                <p className="font-mono text-lg font-extrabold text-indigo-700">
                  {data.registrationCode}
                </p>
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900">{data.participantName}</p>
                <p className="text-xs text-slate-500">{data.participantEmail}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
                <Ticket className="h-3.5 w-3.5" />
                {data.ticketCategoryName} · FREE
              </div>
            </div>

            {data.qrDataUrl && (
              <div className="flex flex-col items-center bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
                <img src={data.qrDataUrl} alt="Entry QR Code" className="h-36 w-36" />
                <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Scan at Check-In
                </span>
              </div>
            )}
          </div>

          {/* Event Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
              <Calendar className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-400">Date & Time</p>
                <p className="font-medium">
                  {new Date(data.event.eventDate).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
                <p className="text-xs text-slate-500">
                  {data.event.startTime} - {data.event.endTime}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
              <MapPin className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-400">Location / Access</p>
                <p className="font-medium">{data.event.venue || data.event.mode}</p>
                {data.event.meetingLink && (
                  <a
                    href={data.event.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-indigo-600 underline"
                  >
                    Join Event Link
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadTicketCard}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <Download className="h-4 w-4" />
                Download QR Ticket (PNG)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Print
              </button>
            </div>

            <Link
              to={`/event/${data.event.slug}`}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Back to Event Page
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
