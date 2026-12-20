import React, { useEffect, useState } from 'react';
import { Trash2, Upload, Image as ImageIcon } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';

export function AdminMedia() {
  const { request } = useAdminApi();
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [altEn, setAltEn] = useState('');
  const [altTa, setAltTa] = useState('');
  const [attribution, setAttribution] = useState('');
  const [usagePermission, setUsagePermission] = useState('Church Authorized');
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [fileSizeBytes, setFileSizeBytes] = useState<number | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    request('/api/admin/media')
      .then(setAssets)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [request]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG, and WebP images are permitted.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Uploaded images must be smaller than 3 MB for optimal page performance.');
      return;
    }
    setError(null);
    setMimeType(file.type);
    setFileSizeBytes(file.size);
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));

    const reader = new FileReader();
    reader.onload = () => setUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const generateAltWithGemini = async () => {
    if (!url.startsWith('data:image/')) {
      setError('Upload an image file first to analyze it with Gemini.');
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: url,
          mimeType,
          lang: 'en',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Image analysis failed');
      if (json.altTextEn) setAltEn(json.altTextEn);
      if (json.altTextTa) setAltTa(json.altTextTa);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await request('/api/admin/media', {
        method: 'POST',
        body: JSON.stringify({
          title,
          url,
          altEn,
          altTa,
          attribution,
          usagePermission,
          mimeType,
          fileSizeBytes,
        }),
      });
      setTitle('');
      setUrl('');
      setAltEn('');
      setAltTa('');
      setAttribution('');
      setFileSizeBytes(null);
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await request(`/api/admin/media/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Media Management</h1>
        <p className="text-sm text-[#64748B]">
          Upload authorized church photography, store bilingual alt text, and record attributions.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#17365D] text-[#17365D] text-sm font-semibold hover:bg-[#17365D]/5 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Upload Image (JPG/PNG/WebP &le; 3MB)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
          {url.startsWith('data:image/') && (
            <button
              type="button"
              onClick={generateAltWithGemini}
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C8A45D]/20 border border-[#C8A45D] text-[#17365D] text-sm font-semibold cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
              <span>{analyzing ? 'Analyzing Photo...' : 'Auto-fill Alt Text via Gemini'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Image URL (or uploaded data)
            </label>
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              English Alt Text
            </label>
            <input
              type="text"
              required
              value={altEn}
              onChange={(e) => setAltEn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Tamil Alt Text
            </label>
            <input
              type="text"
              required
              value={altTa}
              onChange={(e) => setAltTa(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Attribution / Credit
            </label>
            <input
              type="text"
              value={attribution}
              onChange={(e) => setAttribution(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Usage Permission
            </label>
            <input
              type="text"
              required
              value={usagePermission}
              onChange={(e) => setUsagePermission(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Media Asset'}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="text-sm text-[#64748B]">Loading media library...</div>
        ) : (
          assets.map((a) => (
            <div
              key={a.id}
              className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col"
            >
              <img
                src={a.url}
                alt={a.altEn}
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover bg-[#F8FAFC]"
              />
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-[#0F172A]">{a.title}</h3>
                  <p className="text-xs text-[#64748B]">EN: {a.altEn}</p>
                  <p className="text-xs text-[#64748B]">TA: {a.altTa}</p>
                  <p className="text-[11px] text-[#94A3B8]">
                    {a.usagePermission}
                    {a.attribution ? ` · ${a.attribution}` : ''}
                  </p>
                </div>
                <div className="pt-2 flex items-center justify-between border-t border-[#E2E8F0]">
                  <span className="text-[11px] font-mono text-[#64748B] truncate max-w-[180px]">
                    {a.url.startsWith('data:') ? 'Uploaded Data URL' : a.url}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
                    aria-label="Delete media"
                    className="p-1.5 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
