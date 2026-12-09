import { useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { EventDetail, FormFieldConfig, FormFieldType } from '../../types';

interface FormBuilderProps {
  event: EventDetail;
  onUpdated: (fields: FormFieldConfig[]) => void;
}

const FIELD_TYPES: Array<{ value: FormFieldType; label: string }> = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload (Bonus)' },
];

const QUICK_PRESETS: Array<Omit<FormFieldConfig, 'id'>> = [
  { key: 'college_university', label: 'College / University', type: 'short_text', required: false, placeholder: 'Institute name' },
  { key: 'course_branch', label: 'Course / Branch', type: 'short_text', required: false, placeholder: 'e.g. B.Tech CSE' },
  { key: 'year_of_study', label: 'Year of Study', type: 'dropdown', required: false, options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'] },
  { key: 'company', label: 'Company', type: 'short_text', required: false, placeholder: 'Company name' },
  { key: 'designation', label: 'Designation', type: 'short_text', required: false, placeholder: 'Software Engineer' },
  { key: 'age', label: 'Age', type: 'number', required: false, min: 10, max: 100 },
  { key: 'gender', label: 'Gender', type: 'radio', required: false, options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'] },
  { key: 'address', label: 'Address', type: 'long_text', required: false, placeholder: 'City, State' },
  { key: 'resume_or_id', label: 'Resume / Student ID', type: 'file', required: false, helpText: 'PDF or Image up to 5MB' },
];

function slugKey(label: string): string {
  return (
    label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || `field_${Date.now()}`
  );
}

export function FormBuilder({ event, onUpdated }: FormBuilderProps) {
  const { showToast } = useToast();
  const [fields, setFields] = useState<FormFieldConfig[]>(event.formSchema);
  const [saving, setSaving] = useState(false);

  const addPreset = (preset: Omit<FormFieldConfig, 'id'>) => {
    const exists = fields.some((f) => f.key === preset.key);
    const key = exists ? `${preset.key}_${Date.now().toString().slice(-3)}` : preset.key;
    setFields((prev) => [
      ...prev,
      { ...preset, id: `fld-${Date.now()}`, key },
    ]);
  };

  const addCustomField = () => {
    const id = `fld-${Date.now()}`;
    setFields((prev) => [
      ...prev,
      {
        id,
        key: `custom_field_${prev.length + 1}`,
        label: 'Custom Question',
        type: 'short_text',
        required: false,
        placeholder: 'Enter response',
      },
    ]);
  };

  const updateFieldItem = (id: string, patch: Partial<FormFieldConfig>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setFields(next);
  };

  const removeField = (id: string) => {
    if (fields.length <= 1) {
      showToast('Registration form must contain at least one field.', 'error');
      return;
    }
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSave = async () => {
    // Validate unique keys & non-empty options for choice fields
    const usedKeys = new Set<string>();
    const sanitized = fields.map((f) => {
      let key = slugKey(f.key || f.label);
      while (usedKeys.has(key)) key = `${key}_1`;
      usedKeys.add(key);

      const needsOptions = f.type === 'dropdown' || f.type === 'radio' || f.type === 'checkbox';
      const cleanedOptions = needsOptions
        ? (f.options && f.options.length > 0 ? f.options : ['Option 1', 'Option 2'])
        : undefined;

      return { ...f, key, options: cleanedOptions };
    });

    setSaving(true);
    try {
      const res = await apiRequest<{ formSchema: FormFieldConfig[] }>(
        `/api/events/${event.id}/form-schema`,
        {
          method: 'PUT',
          body: JSON.stringify({ fields: sanitized }),
        }
      );
      setFields(res.formSchema);
      onUpdated(res.formSchema);
      showToast('Registration form saved!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save form schema', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Dynamic Registration Form Builder</h2>
          <p className="text-xs text-slate-500">
            Configure participant fields, types, mandatory rules, and validation constraints.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addCustomField}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            Add Custom Field
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Form
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          Quick-Add Common Fields
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_PRESETS.map((preset) => (
            <button
              type="button"
              key={preset.key}
              onClick={() => addPreset(preset)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Field Cards */}
      <div className="space-y-3">
        {fields.map((field, idx) => {
          const isChoice =
            field.type === 'dropdown' || field.type === 'radio' || field.type === 'checkbox';
          const isText = field.type === 'short_text' || field.type === 'long_text';
          const isNum = field.type === 'number';

          return (
            <div
              key={field.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-slate-900 text-sm">{field.label || 'Untitled'}</span>
                  {field.required && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600">
                      Required
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveField(idx, -1)}
                    disabled={idx === 0}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, 1)}
                    disabled={idx === fields.length - 1}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(field.id)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Field Label</label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) =>
                      updateFieldItem(field.id, {
                        label: e.target.value,
                        key: field.id.startsWith('fld-full') || field.id.startsWith('fld-email') || field.id.startsWith('fld-phone')
                          ? field.key
                          : slugKey(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Field Type</label>
                  <select
                    value={field.type}
                    onChange={(e) => {
                      const nextType = e.target.value as FormFieldType;
                      updateFieldItem(field.id, {
                        type: nextType,
                        options:
                          nextType === 'dropdown' || nextType === 'radio' || nextType === 'checkbox'
                            ? field.options?.length
                              ? field.options
                              : ['Option 1', 'Option 2']
                            : undefined,
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => updateFieldItem(field.id, { required: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    Mandatory Field
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Placeholder</label>
                  <input
                    type="text"
                    value={field.placeholder || ''}
                    onChange={(e) => updateFieldItem(field.id, { placeholder: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Help Text</label>
                  <input
                    type="text"
                    value={field.helpText || ''}
                    onChange={(e) => updateFieldItem(field.id, { helpText: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              {isChoice && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Custom Options (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(field.options || []).join(', ')}
                    onChange={(e) =>
                      updateFieldItem(field.id, {
                        options: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Option 1, Option 2, Option 3"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              )}

              {isText && (
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Min Length (Bonus rule)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={field.minLength ?? ''}
                      onChange={(e) =>
                        updateFieldItem(field.id, {
                          minLength: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Max Length (Bonus rule)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={field.maxLength ?? ''}
                      onChange={(e) =>
                        updateFieldItem(field.id, {
                          maxLength: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                </div>
              )}

              {isNum && (
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Minimum Value
                    </label>
                    <input
                      type="number"
                      value={field.min ?? ''}
                      onChange={(e) =>
                        updateFieldItem(field.id, {
                          min: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Maximum Value
                    </label>
                    <input
                      type="number"
                      value={field.max ?? ''}
                      onChange={(e) =>
                        updateFieldItem(field.id, {
                          max: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
