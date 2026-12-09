import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  GripVertical,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { ImageUploader } from '../ImageUploader';
import { LandingPageRenderer } from '../LandingPageRenderer';
import type {
  EventDetail,
  FontChoice,
  LandingConfig,
  LandingSection,
  LandingTemplate,
  SectionType,
} from '../../types';

interface LandingPageBuilderProps {
  event: EventDetail;
  onUpdated: (config: LandingConfig, mediaUpdate?: { bannerUrl?: string | null; logoUrl?: string | null }) => void;
}

const SECTION_TEMPLATES: Array<{ type: SectionType; label: string }> = [
  { type: 'about', label: 'About the Event' },
  { type: 'schedule', label: 'Event Schedule' },
  { type: 'speakers', label: 'Speakers / Guests' },
  { type: 'sponsors', label: 'Sponsors' },
  { type: 'venue', label: 'Venue Details' },
  { type: 'faqs', label: 'FAQs' },
  { type: 'contact', label: 'Contact Information' },
];

export function LandingPageBuilder({ event, onUpdated }: LandingPageBuilderProps) {
  const { showToast } = useToast();
  const [config, setConfig] = useState<LandingConfig>(event.landingConfig);
  const [bannerUrl, setBannerUrl] = useState<string | null>(event.bannerUrl);
  const [logoUrl, setLogoUrl] = useState<string | null>(event.logoUrl);
  const [saving, setSaving] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [expandedSecId, setExpandedSecId] = useState<string | null>(
    event.landingConfig.sections?.[0]?.id || null
  );

  const updateField = <K extends keyof LandingConfig>(key: K, value: LandingConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= config.sections.length) return;
    const next = [...config.sections];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    updateField('sections', next);
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) return;
    const next = [...config.sections];
    const [removed] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, removed);
    updateField('sections', next);
    setDragIndex(null);
  };

  const updateSection = (id: string, patch: Partial<LandingSection>) => {
    updateField(
      'sections',
      config.sections.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const updateSectionData = (id: string, dataPatch: Record<string, unknown>) => {
    updateField(
      'sections',
      config.sections.map((s) =>
        s.id === id ? { ...s, data: { ...s.data, ...dataPatch } } : s
      )
    );
  };

  const addSection = (type: SectionType) => {
    const label = SECTION_TEMPLATES.find((t) => t.type === type)?.label || 'Section';
    const defaultData: Record<string, unknown> =
      type === 'about'
        ? { content: event.description }
        : type === 'schedule'
          ? { items: [{ time: '10:00 AM', title: 'Session Title', description: 'Details' }] }
          : type === 'speakers'
            ? { items: [{ name: 'Speaker Name', role: 'Speaker', organization: '', bio: '' }] }
            : type === 'sponsors'
              ? { items: [{ name: 'Sponsor Name', tier: 'Partner' }] }
              : type === 'venue'
                ? { venueName: event.venue || 'Main Hall', address: event.venue || '', instructions: '' }
                : type === 'faqs'
                  ? { items: [{ question: 'Sample Question?', answer: 'Answer goes here.' }] }
                  : {
                      organizerName: event.organizerName,
                      email: event.contactEmail,
                      phone: event.contactPhone,
                      note: '',
                    };

    const newSec: LandingSection = {
      id: `sec-${type}-${Date.now()}`,
      type,
      title: label,
      enabled: true,
      data: defaultData,
    };
    updateField('sections', [...config.sections, newSec]);
    setExpandedSecId(newSec.id);
  };

  const removeSection = (id: string) => {
    if (config.sections.length <= 1) {
      showToast('Keep at least one section on your landing page.', 'error');
      return;
    }
    updateField(
      'sections',
      config.sections.filter((s) => s.id !== id)
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiRequest(`/api/events/${event.id}/landing-page`, {
        method: 'PUT',
        body: JSON.stringify(config),
      });
      if (bannerUrl !== event.bannerUrl || logoUrl !== event.logoUrl) {
        await apiRequest(`/api/events/${event.id}`, {
          method: 'PUT',
          body: JSON.stringify({ bannerUrl, logoUrl }),
        });
      }
      onUpdated(config, { bannerUrl, logoUrl });
      showToast('Landing page saved!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save landing page', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Builder Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Landing Page Builder</h2>
          <p className="text-xs text-slate-500">
            Customize template, colors, fonts, highlights, and drag-and-drop sections.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLivePreview(!showLivePreview)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-4 w-4" />
            {showLivePreview ? 'Hide Split Preview' : 'Show Split Preview'}
          </button>
          <a
            href={`/event/${event.slug}?preview=true`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            <Eye className="h-4 w-4" />
            Full Page Preview
          </a>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Landing Page
          </button>
        </div>
      </div>

      {/* Main Builder + Live Preview Grid */}
      <div className={`grid gap-6 ${showLivePreview ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'}`}>
        {/* Left Controls */}
        <div className={`${showLivePreview ? 'xl:col-span-5' : ''} space-y-5`}>
          {/* Template & Theme */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              1. Template & Theme
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'modern', label: 'Modern Hero' },
                  { id: 'summit', label: 'Tech Summit' },
                  { id: 'editorial', label: 'Editorial' },
                ] as Array<{ id: LandingTemplate; label: string }>
              ).map((tpl) => (
                <button
                  type="button"
                  key={tpl.id}
                  onClick={() => updateField('template', tpl.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    config.template === tpl.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Primary</label>
                <input
                  type="color"
                  value={config.primaryColor}
                  onChange={(e) => updateField('primaryColor', e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Accent</label>
                <input
                  type="color"
                  value={config.accentColor}
                  onChange={(e) => updateField('accentColor', e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Page Bg</label>
                <input
                  type="color"
                  value={config.backgroundColor}
                  onChange={(e) => updateField('backgroundColor', e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Typography</label>
              <select
                value={config.font}
                onChange={(e) => updateField('font', e.target.value as FontChoice)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="sans">Inter (Clean Modern Sans)</option>
                <option value="display">Space Grotesk (Bold Tech Display)</option>
                <option value="serif">Playfair Display (Editorial Serif)</option>
              </select>
            </div>
          </div>

          {/* Hero, Banner & Highlights */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              2. Hero, Banner & Highlights
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Hero Heading</label>
              <input
                type="text"
                value={config.heroHeading}
                onChange={(e) => updateField('heroHeading', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Hero Subheading</label>
              <textarea
                rows={2}
                value={config.heroSubheading}
                onChange={(e) => updateField('heroSubheading', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">CTA Button Text</label>
              <input
                type="text"
                value={config.ctaText}
                onChange={(e) => updateField('ctaText', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ImageUploader
                label="Custom Banner"
                value={bannerUrl}
                onChange={setBannerUrl}
                aspect="banner"
              />
              <ImageUploader
                label="Event Logo"
                value={logoUrl}
                onChange={setLogoUrl}
                aspect="square"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Key Highlights</label>
                <button
                  type="button"
                  onClick={() => updateField('highlights', [...(config.highlights || []), 'New highlight'])}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  + Add Highlight
                </button>
              </div>
              {(config.highlights || []).map((hl, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={hl}
                    onChange={(e) => {
                      const next = [...config.highlights];
                      next[idx] = e.target.value;
                      updateField('highlights', next);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'highlights',
                        config.highlights.filter((_, i) => i !== idx)
                      )
                    }
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Sections Drag & Drop + Content Editor */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                3. Page Sections (Drag or Reorder)
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SECTION_TEMPLATES.map((tpl) => (
                <button
                  type="button"
                  key={tpl.type}
                  onClick={() => addSection(tpl.type)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200"
                >
                  <Plus className="h-3 w-3" />
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {config.sections.map((sec, idx) => {
                const isExpanded = expandedSecId === sec.id;
                return (
                  <div
                    key={sec.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDrop(idx)}
                    className={`rounded-xl border transition ${
                      dragIndex === idx
                        ? 'border-indigo-400 bg-indigo-50/40'
                        : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 p-3">
                      <GripVertical className="h-4 w-4 text-slate-400 cursor-grab shrink-0" />
                      <input
                        type="checkbox"
                        checked={sec.enabled}
                        onChange={(e) => updateSection(sec.id, { enabled: e.target.checked })}
                        className="rounded border-slate-300 text-indigo-600"
                        title="Show/hide section"
                      />
                      <button
                        type="button"
                        onClick={() => setExpandedSecId(isExpanded ? null : sec.id)}
                        className="flex-1 text-left text-sm font-semibold text-slate-800 truncate"
                      >
                        {sec.title}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === config.sections.length - 1}
                          className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(sec.id)}
                          className="rounded p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                          title="Remove section"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-200 bg-white p-3.5 space-y-3 rounded-b-xl">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Section Heading
                          </label>
                          <input
                            type="text"
                            value={sec.title}
                            onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </div>

                        {sec.type === 'about' && (
                          <textarea
                            rows={4}
                            value={String(sec.data.content || '')}
                            onChange={(e) => updateSectionData(sec.id, { content: e.target.value })}
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        )}

                        {sec.type === 'schedule' && (
                          <div className="space-y-2">
                            {((sec.data.items as Array<{ time: string; title: string; description?: string }>) || []).map(
                              (item, itemIdx, arr) => (
                                <div key={itemIdx} className="rounded-lg border border-slate-200 p-2.5 space-y-1.5">
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      placeholder="Time"
                                      value={item.time}
                                      onChange={(e) => {
                                        const next = [...arr];
                                        next[itemIdx] = { ...item, time: e.target.value };
                                        updateSectionData(sec.id, { items: next });
                                      }}
                                      className="w-32 rounded border border-slate-300 px-2 py-1 text-xs"
                                    />
                                    <input
                                      type="text"
                                      placeholder="Session Title"
                                      value={item.title}
                                      onChange={(e) => {
                                        const next = [...arr];
                                        next[itemIdx] = { ...item, title: e.target.value };
                                        updateSectionData(sec.id, { items: next });
                                      }}
                                      className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSectionData(sec.id, {
                                          items: arr.filter((_, i) => i !== itemIdx),
                                        })
                                      }
                                      className="text-rose-500"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="Description"
                                    value={item.description || ''}
                                    onChange={(e) => {
                                      const next = [...arr];
                                      next[itemIdx] = { ...item, description: e.target.value };
                                      updateSectionData(sec.id, { items: next });
                                    }}
                                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                                  />
                                </div>
                              )
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const arr = (sec.data.items as unknown[]) || [];
                                updateSectionData(sec.id, {
                                  items: [...arr, { time: '12:00 PM', title: 'New Session', description: '' }],
                                });
                              }}
                              className="text-xs font-semibold text-indigo-600"
                            >
                              + Add Schedule Slot
                            </button>
                          </div>
                        )}

                        {sec.type === 'speakers' && (
                          <div className="space-y-2">
                            {(
                              (sec.data.items as Array<{
                                name: string;
                                role: string;
                                organization?: string;
                                bio?: string;
                              }>) || []
                            ).map((sp, spIdx, arr) => (
                              <div key={spIdx} className="rounded-lg border border-slate-200 p-2.5 space-y-1.5">
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    placeholder="Speaker Name"
                                    value={sp.name}
                                    onChange={(e) => {
                                      const next = [...arr];
                                      next[spIdx] = { ...sp, name: e.target.value };
                                      updateSectionData(sec.id, { items: next });
                                    }}
                                    className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                                  />
                                  <input
                                    type="text"
                                    placeholder="Role"
                                    value={sp.role}
                                    onChange={(e) => {
                                      const next = [...arr];
                                      next[spIdx] = { ...sp, role: e.target.value };
                                      updateSectionData(sec.id, { items: next });
                                    }}
                                    className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSectionData(sec.id, {
                                        items: arr.filter((_, i) => i !== spIdx),
                                      })
                                    }
                                    className="text-rose-500"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  placeholder="Organization / Company"
                                  value={sp.organization || ''}
                                  onChange={(e) => {
                                    const next = [...arr];
                                    next[spIdx] = { ...sp, organization: e.target.value };
                                    updateSectionData(sec.id, { items: next });
                                  }}
                                  className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                                />
                                <input
                                  type="text"
                                  placeholder="Short Bio"
                                  value={sp.bio || ''}
                                  onChange={(e) => {
                                    const next = [...arr];
                                    next[spIdx] = { ...sp, bio: e.target.value };
                                    updateSectionData(sec.id, { items: next });
                                  }}
                                  className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const arr = (sec.data.items as unknown[]) || [];
                                updateSectionData(sec.id, {
                                  items: [
                                    ...arr,
                                    { name: 'Guest Speaker', role: 'Panelist', organization: '', bio: '' },
                                  ],
                                });
                              }}
                              className="text-xs font-semibold text-indigo-600"
                            >
                              + Add Speaker
                            </button>
                          </div>
                        )}

                        {sec.type === 'sponsors' && (
                          <div className="space-y-2">
                            {(
                              (sec.data.items as Array<{ name: string; tier?: string }>) || []
                            ).map((sp, spIdx, arr) => (
                              <div key={spIdx} className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="Sponsor Name"
                                  value={sp.name}
                                  onChange={(e) => {
                                    const next = [...arr];
                                    next[spIdx] = { ...sp, name: e.target.value };
                                    updateSectionData(sec.id, { items: next });
                                  }}
                                  className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                                />
                                <input
                                  type="text"
                                  placeholder="Tier (e.g. Gold)"
                                  value={sp.tier || ''}
                                  onChange={(e) => {
                                    const next = [...arr];
                                    next[spIdx] = { ...sp, tier: e.target.value };
                                    updateSectionData(sec.id, { items: next });
                                  }}
                                  className="w-28 rounded border border-slate-300 px-2 py-1 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSectionData(sec.id, {
                                      items: arr.filter((_, i) => i !== spIdx),
                                    })
                                  }
                                  className="text-rose-500"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const arr = (sec.data.items as unknown[]) || [];
                                updateSectionData(sec.id, {
                                  items: [...arr, { name: 'New Sponsor', tier: 'Community' }],
                                });
                              }}
                              className="text-xs font-semibold text-indigo-600"
                            >
                              + Add Sponsor
                            </button>
                          </div>
                        )}

                        {sec.type === 'venue' && (
                          <div className="space-y-2">
                            <input
                              type="text"
                              placeholder="Venue Name"
                              value={String(sec.data.venueName || '')}
                              onChange={(e) => updateSectionData(sec.id, { venueName: e.target.value })}
                              className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="text"
                              placeholder="Address"
                              value={String(sec.data.address || '')}
                              onChange={(e) => updateSectionData(sec.id, { address: e.target.value })}
                              className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                            <textarea
                              rows={2}
                              placeholder="Arrival instructions / parking / stream note"
                              value={String(sec.data.instructions || '')}
                              onChange={(e) => updateSectionData(sec.id, { instructions: e.target.value })}
                              className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        )}

                        {sec.type === 'faqs' && (
                          <div className="space-y-2">
                            {(
                              (sec.data.items as Array<{ question: string; answer: string }>) || []
                            ).map((faq, fIdx, arr) => (
                              <div key={fIdx} className="rounded-lg border border-slate-200 p-2 space-y-1.5">
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    placeholder="Question"
                                    value={faq.question}
                                    onChange={(e) => {
                                      const next = [...arr];
                                      next[fIdx] = { ...faq, question: e.target.value };
                                      updateSectionData(sec.id, { items: next });
                                    }}
                                    className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSectionData(sec.id, {
                                        items: arr.filter((_, i) => i !== fIdx),
                                      })
                                    }
                                    className="text-rose-500"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <textarea
                                  rows={2}
                                  placeholder="Answer"
                                  value={faq.answer}
                                  onChange={(e) => {
                                    const next = [...arr];
                                    next[fIdx] = { ...faq, answer: e.target.value };
                                    updateSectionData(sec.id, { items: next });
                                  }}
                                  className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const arr = (sec.data.items as unknown[]) || [];
                                updateSectionData(sec.id, {
                                  items: [...arr, { question: 'New Question?', answer: 'Answer here.' }],
                                });
                              }}
                              className="text-xs font-semibold text-indigo-600"
                            >
                              + Add FAQ
                            </button>
                          </div>
                        )}

                        {sec.type === 'contact' && (
                          <div className="space-y-2">
                            <input
                              type="text"
                              placeholder="Organizer Name"
                              value={String(sec.data.organizerName || '')}
                              onChange={(e) =>
                                updateSectionData(sec.id, { organizerName: e.target.value })
                              }
                              className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="email"
                                placeholder="Contact Email"
                                value={String(sec.data.email || '')}
                                onChange={(e) => updateSectionData(sec.id, { email: e.target.value })}
                                className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="tel"
                                placeholder="Contact Phone"
                                value={String(sec.data.phone || '')}
                                onChange={(e) => updateSectionData(sec.id, { phone: e.target.value })}
                                className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <input
                              type="text"
                              placeholder="Contact note"
                              value={String(sec.data.note || '')}
                              onChange={(e) => updateSectionData(sec.id, { note: e.target.value })}
                              className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live WYSIWYG Preview */}
        {showLivePreview && (
          <div className="xl:col-span-7">
            <div className="sticky top-20 rounded-2xl border border-slate-300 bg-white overflow-hidden shadow-md">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-mono text-slate-500">
                    /event/{event.slug}
                  </span>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  Live Preview
                </span>
              </div>
              <div className="max-h-[78vh] overflow-y-auto">
                <LandingPageRenderer
                  event={{ ...event, bannerUrl, logoUrl }}
                  config={config}
                  isPreview
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
