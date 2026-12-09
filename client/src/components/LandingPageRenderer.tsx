import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
  Video,
} from 'lucide-react';
import type { LandingConfig, LandingSection } from '../types';

interface LandingEventMeta {
  title: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  mode: string;
  venue: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
  galleryUrls?: string[];
  promoVideoUrl?: string | null;
  organizerName: string;
  totalRemaining?: number;
}

interface LandingPageRendererProps {
  event: LandingEventMeta;
  config: LandingConfig;
  registrationSlot?: React.ReactNode;
  isPreview?: boolean;
}

const FONT_FAMILIES: Record<string, string> = {
  sans: "'Inter', system-ui, sans-serif",
  display: "'Space Grotesk', system-ui, sans-serif",
  serif: "'Playfair Display', Georgia, serif",
};

function getYoutubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.slice(1);
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function LandingPageRenderer({
  event,
  config,
  registrationSlot,
  isPreview = false,
}: LandingPageRendererProps) {
  const fontFamily = FONT_FAMILIES[config.font] || FONT_FAMILIES.sans;
  const primary = config.primaryColor || '#4f46e5';
  const accent = config.accentColor || '#0ea5e9';
  const bg = config.backgroundColor || '#ffffff';
  const isSummit = config.template === 'summit';
  const isEditorial = config.template === 'editorial';

  const formattedDate = event.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Date TBA';

  const enabledSections = (config.sections || []).filter((s) => s.enabled);

  const renderSectionContent = (sec: LandingSection) => {
    const data = sec.data || {};
    if (sec.type === 'about') {
      return (
        <p className="whitespace-pre-line text-base leading-relaxed text-slate-600">
          {String(data.content || '')}
        </p>
      );
    }

    if (sec.type === 'schedule') {
      const items = (data.items as Array<{ time: string; title: string; description?: string }>) || [];
      return (
        <div className="space-y-4">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={`flex flex-col sm:flex-row sm:items-start gap-3 p-4 border ${
                isEditorial ? 'border-slate-300 rounded-none' : 'border-slate-200 rounded-2xl'
              } bg-white/80`}
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: primary }}
              >
                <Clock className="h-3.5 w-3.5" />
                {item.time}
              </span>
              <div>
                <h4 className="font-bold text-slate-900">{item.title}</h4>
                {item.description && (
                  <p className="mt-1 text-sm text-slate-600">{item.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (sec.type === 'speakers') {
      const items =
        (data.items as Array<{
          name: string;
          role: string;
          organization?: string;
          bio?: string;
          avatarUrl?: string;
        }>) || [];
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((sp, idx) => (
            <div
              key={idx}
              className={`border border-slate-200 bg-white p-5 ${
                isEditorial ? 'rounded-none' : 'rounded-2xl shadow-sm'
              }`}
            >
              <div className="flex items-center gap-3.5">
                {sp.avatarUrl ? (
                  <img
                    src={sp.avatarUrl}
                    alt={sp.name}
                    className="h-14 w-14 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full text-white font-bold text-lg shrink-0"
                    style={{ backgroundColor: primary }}
                  >
                    {sp.name ? sp.name.slice(0, 2).toUpperCase() : <User className="h-6 w-6" />}
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-slate-900">{sp.name}</h4>
                  <p className="text-xs font-semibold" style={{ color: accent }}>
                    {sp.role}
                  </p>
                  {sp.organization && (
                    <p className="text-xs text-slate-500">{sp.organization}</p>
                  )}
                </div>
              </div>
              {sp.bio && <p className="mt-3 text-sm text-slate-600 leading-relaxed">{sp.bio}</p>}
            </div>
          ))}
        </div>
      );
    }

    if (sec.type === 'sponsors') {
      const items =
        (data.items as Array<{ name: string; tier?: string; logoUrl?: string; website?: string }>) ||
        [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {items.map((sp, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-5 text-center"
            >
              {sp.logoUrl ? (
                <img src={sp.logoUrl} alt={sp.name} className="h-12 object-contain mb-2" />
              ) : (
                <div className="text-base font-bold text-slate-800">{sp.name}</div>
              )}
              {sp.tier && (
                <span
                  className="mt-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: accent }}
                >
                  {sp.tier}
                </span>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (sec.type === 'venue') {
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
          <div className="flex items-start gap-3">
            <div
              className="rounded-xl p-2.5 text-white shrink-0"
              style={{ backgroundColor: primary }}
            >
              {event.mode === 'ONLINE' ? (
                <Globe className="h-5 w-5" />
              ) : (
                <MapPin className="h-5 w-5" />
              )}
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-base">
                {String(data.venueName || event.venue || 'Online Event')}
              </h4>
              {Boolean(data.address) && (
                <p className="text-sm text-slate-600 mt-0.5">{String(data.address)}</p>
              )}
              {Boolean(data.instructions) && (
                <p className="text-sm text-slate-500 mt-2">{String(data.instructions)}</p>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (sec.type === 'faqs') {
      const items = (data.items as Array<{ question: string; answer: string }>) || [];
      return (
        <div className="space-y-3">
          {items.map((faq, idx) => (
            <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h4 className="flex items-start gap-2 font-bold text-slate-900">
                <HelpCircle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: primary }} />
                {faq.question}
              </h4>
              <p className="mt-2 pl-7 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      );
    }

    if (sec.type === 'contact') {
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-bold text-slate-900">
              {String(data.organizerName || event.organizerName)}
            </h4>
            {Boolean(data.note) && <p className="text-sm text-slate-500 mt-1">{String(data.note)}</p>}
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            {Boolean(data.email) && (
              <a
                href={`mailto:${String(data.email)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
              >
                <Mail className="h-4 w-4" style={{ color: primary }} />
                {String(data.email)}
              </a>
            )}
            {Boolean(data.phone) && (
              <a
                href={`tel:${String(data.phone)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
              >
                <Phone className="h-4 w-4" style={{ color: primary }} />
                {String(data.phone)}
              </a>
            )}
          </div>
        </div>
      );
    }

    return null;
  };

  const embedUrl = event.promoVideoUrl ? getYoutubeEmbedUrl(event.promoVideoUrl) : null;

  return (
    <div style={{ backgroundColor: bg, fontFamily }} className="min-h-full text-slate-900">
      {/* Hero Banner */}
      <header
        className={`relative overflow-hidden ${
          isSummit
            ? 'bg-slate-950 text-white'
            : isEditorial
              ? 'bg-stone-100 text-slate-900 border-b-2 border-slate-900'
              : 'text-white'
        }`}
        style={
          !isSummit && !isEditorial
            ? {
                background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
              }
            : undefined
        }
      >
        {event.bannerUrl && (
          <img
            src={event.bannerUrl}
            alt={event.title}
            className={`absolute inset-0 h-full w-full object-cover ${
              isEditorial ? 'opacity-15' : 'opacity-25'
            }`}
          />
        )}
        <div className="relative mx-auto max-w-5xl px-6 py-14 sm:py-20">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            {event.logoUrl && (
              <img
                src={event.logoUrl}
                alt="Event Logo"
                className="h-12 w-12 rounded-xl object-cover bg-white p-1 shadow"
              />
            )}
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                isEditorial
                  ? 'bg-slate-900 text-white'
                  : 'bg-white/20 backdrop-blur-sm text-white border border-white/25'
              }`}
            >
              {event.category} · {event.mode}
            </span>
            {event.totalRemaining !== undefined && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isEditorial ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-500/90 text-white'
                }`}
              >
                {event.totalRemaining > 0
                  ? `${event.totalRemaining} Free Seats Left`
                  : 'Sold Out'}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            {config.heroHeading || event.title}
          </h1>
          {config.heroSubheading && (
            <p
              className={`mt-4 text-base sm:text-lg max-w-2xl leading-relaxed ${
                isEditorial ? 'text-slate-700' : 'text-white/90'
              }`}
            >
              {config.heroSubheading}
            </p>
          )}

          <div
            className={`mt-6 flex flex-wrap gap-4 text-sm font-medium ${
              isEditorial ? 'text-slate-800' : 'text-white/90'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {formattedDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {event.startTime} - {event.endTime}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {event.venue || event.mode}
            </span>
          </div>

          <div className="mt-8">
            <a
              href={isPreview ? undefined : '#register'}
              onClick={isPreview ? (e) => e.preventDefault() : undefined}
              className={`inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold shadow-lg transition cursor-pointer ${
                isEditorial ? 'rounded-none text-white' : 'rounded-xl text-white hover:opacity-95'
              }`}
              style={{ backgroundColor: isSummit ? accent : isEditorial ? primary : '#0f172a' }}
            >
              {config.ctaText || 'Register Now (Free)'}
            </a>
          </div>
        </div>
      </header>

      {/* Highlights Strip */}
      {config.showHighlights && config.highlights?.length > 0 && (
        <div className="border-b border-slate-200 bg-white/80">
          <div className="mx-auto max-w-5xl px-6 py-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {config.highlights.map((hl, idx) => (
              <div key={idx} className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: primary }} />
                <span>{hl}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Dynamic Sections */}
      <main className="mx-auto max-w-5xl px-6 py-12 space-y-12">
        {enabledSections.map((sec) => (
          <section key={sec.id} className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span
                className="h-6 w-1.5 rounded-full"
                style={{ backgroundColor: primary }}
              />
              <h2 className="text-2xl font-bold text-slate-900">{sec.title}</h2>
            </div>
            {renderSectionContent(sec)}
          </section>
        ))}

        {/* Bonus Gallery & Video */}
        {(event.galleryUrls?.length || embedUrl || event.promoVideoUrl) && (
          <section className="space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
              <h2 className="text-2xl font-bold text-slate-900">Event Gallery & Preview</h2>
            </div>
            {event.galleryUrls && event.galleryUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {event.galleryUrls.map((url, idx) => (
                  <img
                    key={idx}
                    src={url}
                    alt={`Event photo ${idx + 1}`}
                    className="h-36 w-full rounded-xl object-cover border border-slate-200"
                  />
                ))}
              </div>
            )}
            {embedUrl ? (
              <div className="aspect-video overflow-hidden rounded-2xl border border-slate-200 bg-black">
                <iframe
                  src={embedUrl}
                  title="Promotional Video"
                  className="h-full w-full"
                  allowFullScreen
                />
              </div>
            ) : (
              event.promoVideoUrl && (
                <a
                  href={event.promoVideoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-slate-50"
                >
                  <Video className="h-4 w-4" />
                  Watch Promotional Video
                </a>
              )
            )}
          </section>
        )}

        {/* Registration Section */}
        <section
          id="register"
          className={`border-2 bg-white p-6 sm:p-8 shadow-sm ${
            isEditorial ? 'rounded-none border-slate-900' : 'rounded-3xl border-slate-200'
          }`}
        >
          {registrationSlot ? (
            registrationSlot
          ) : (
            <div className="text-center py-6 space-y-2">
              <Sparkles className="mx-auto h-7 w-7" style={{ color: primary }} />
              <h3 className="text-lg font-bold text-slate-900">
                Registration Form & Free Tickets Appear Here
              </h3>
              <p className="text-sm text-slate-500">
                Visitors select a free ticket category and fill out your custom form fields right here.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
