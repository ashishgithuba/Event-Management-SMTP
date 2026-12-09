import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { uploadFile } from '../lib/api';
import { useToast } from '../context/ToastContext';

interface ImageUploaderProps {
  label: string;
  value?: string | null;
  onChange: (url: string | null) => void;
  aspect?: 'square' | 'banner';
  hint?: string;
}

export function ImageUploader({
  label,
  value,
  onChange,
  aspect = 'square',
  hint = 'PNG, JPG, WebP up to 5MB',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadFile('/api/upload/image', file);
      onChange(res.url);
      showToast('Image uploaded successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      {value ? (
        <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
          <img
            src={value}
            alt={label}
            className={aspect === 'banner' ? 'w-full h-40 object-cover' : 'w-28 h-28 object-cover'}
          />
          <div className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow hover:bg-slate-100"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="rounded-lg bg-rose-600 p-1.5 text-white shadow hover:bg-rose-700"
              aria-label="Remove image"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/40 transition text-center px-4 ${
            aspect === 'banner' ? 'w-full h-36' : 'w-36 h-32'
          }`}
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
          ) : (
            <>
              <ImagePlus className="h-6 w-6 text-slate-400 mb-1.5" />
              <span className="text-xs font-semibold text-slate-700">Upload Image</span>
              <span className="text-[11px] text-slate-400 mt-0.5">{hint}</span>
            </>
          )}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
