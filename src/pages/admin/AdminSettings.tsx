import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';
import { ChurchSettings, useSite } from '../../contexts/SiteContext.tsx';

export function AdminSettings() {
  const { request } = useAdminApi();
  const { reload } = useSite();
  const [form, setForm] = useState<ChurchSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    request<ChurchSettings>('/api/admin/settings')
      .then(setForm)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [request]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Logo must be PNG, JPG, or WebP.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setError('Logo file must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm({ ...form, logoUrl: reader.result as string });
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const updated = await request<ChurchSettings>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setForm(updated);
      await reload();
      setSavedMsg('Website settings saved and published.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-sm text-[#64748B]">Loading website settings...</div>;
  }

  if (!form) {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
        {error || 'Unable to load settings.'}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Website Settings</h1>
          <p className="text-sm text-[#64748B]">
            Configure official church name, logo, address, phone, social links, and worship timings.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#17365D] text-white text-sm font-semibold cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
          {savedMsg}
        </div>
      )}

      {/* Identity & Logo */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#0F172A]">Church Identity & Official Logo</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Church Name (Tamil)
            </label>
            <input
              type="text"
              value={form.churchNameTa}
              onChange={(e) => setForm({ ...form, churchNameTa: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Church Name (English)
            </label>
            <input
              type="text"
              value={form.churchNameEn}
              onChange={(e) => setForm({ ...form, churchNameEn: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Tagline (Tamil)</label>
            <input
              type="text"
              value={form.taglineTa}
              onChange={(e) => setForm({ ...form, taglineTa: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Tagline (English)
            </label>
            <input
              type="text"
              value={form.taglineEn}
              onChange={(e) => setForm({ ...form, taglineEn: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#17365D] text-[#17365D] text-xs font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Upload Official Church Logo</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoUpload}
              className="sr-only"
            />
          </label>
          {form.logoUrl && (
            <button
              type="button"
              onClick={() => setForm({ ...form, logoUrl: '' })}
              className="text-xs text-red-700 hover:underline cursor-pointer"
            >
              Remove Logo
            </button>
          )}
        </div>
      </section>

      {/* Contact & Maps */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#0F172A]">Contact Details & Social URLs</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Official Address (Tamil)
            </label>
            <textarea
              rows={2}
              value={form.addressTa}
              onChange={(e) => setForm({ ...form, addressTa: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Official Address (English)
            </label>
            <textarea
              rows={2}
              value={form.addressEn}
              onChange={(e) => setForm({ ...form, addressEn: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Phone Number</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Church Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              WhatsApp Number (with country code, e.g. +91...)
            </label>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Google Maps URL</label>
            <input
              type="url"
              value={form.googleMapsUrl}
              onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Map Latitude (Optional, e.g. 13.0827)
            </label>
            <input
              type="number"
              step="any"
              value={form.latitude ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  latitude: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Map Longitude (Optional, e.g. 80.2707)
            </label>
            <input
              type="number"
              step="any"
              value={form.longitude ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  longitude: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Official YouTube Channel URL
            </label>
            <input
              type="url"
              value={form.youtubeChannelUrl}
              onChange={(e) => setForm({ ...form, youtubeChannelUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Facebook URL</label>
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
        </div>
      </section>

      {/* Pastor Message */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#0F172A]">Pastor's Welcome Message</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Pastor Name (Tamil)"
            value={form.pastorNameTa}
            onChange={(e) => setForm({ ...form, pastorNameTa: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
          />
          <input
            type="text"
            placeholder="Pastor Name (English)"
            value={form.pastorNameEn}
            onChange={(e) => setForm({ ...form, pastorNameEn: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
          />
          <textarea
            rows={3}
            placeholder="Welcome Message (Tamil)"
            value={form.pastorMessageTa}
            onChange={(e) => setForm({ ...form, pastorMessageTa: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
          />
          <textarea
            rows={3}
            placeholder="Welcome Message (English)"
            value={form.pastorMessageEn}
            onChange={(e) => setForm({ ...form, pastorMessageEn: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
          />
        </div>
      </section>

      {/* Weekly Worship Schedule */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A]">Weekly Worship Schedule</h2>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                worshipSchedule: [
                  ...form.worshipSchedule,
                  { dayEn: '', dayTa: '', time: '', locationEn: '', locationTa: '' },
                ],
              })
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Service</span>
          </button>
        </div>

        <div className="space-y-3">
          {form.worshipSchedule.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center border border-[#E2E8F0] rounded-lg p-3"
            >
              <input
                type="text"
                placeholder="Day/Service (TA)"
                value={row.dayTa}
                onChange={(e) => {
                  const next = [...form.worshipSchedule];
                  next[idx] = { ...row, dayTa: e.target.value };
                  setForm({ ...form, worshipSchedule: next });
                }}
                className="px-2.5 py-1.5 rounded border border-[#E2E8F0] text-xs"
              />
              <input
                type="text"
                placeholder="Day/Service (EN)"
                value={row.dayEn}
                onChange={(e) => {
                  const next = [...form.worshipSchedule];
                  next[idx] = { ...row, dayEn: e.target.value };
                  setForm({ ...form, worshipSchedule: next });
                }}
                className="px-2.5 py-1.5 rounded border border-[#E2E8F0] text-xs"
              />
              <input
                type="text"
                placeholder="Time (e.g. 08:30 AM)"
                value={row.time}
                onChange={(e) => {
                  const next = [...form.worshipSchedule];
                  next[idx] = { ...row, time: e.target.value };
                  setForm({ ...form, worshipSchedule: next });
                }}
                className="px-2.5 py-1.5 rounded border border-[#E2E8F0] text-xs"
              />
              <input
                type="text"
                placeholder="Location (TA)"
                value={row.locationTa}
                onChange={(e) => {
                  const next = [...form.worshipSchedule];
                  next[idx] = { ...row, locationTa: e.target.value };
                  setForm({ ...form, worshipSchedule: next });
                }}
                className="px-2.5 py-1.5 rounded border border-[#E2E8F0] text-xs"
              />
              <input
                type="text"
                placeholder="Location (EN)"
                value={row.locationEn}
                onChange={(e) => {
                  const next = [...form.worshipSchedule];
                  next[idx] = { ...row, locationEn: e.target.value };
                  setForm({ ...form, worshipSchedule: next });
                }}
                className="px-2.5 py-1.5 rounded border border-[#E2E8F0] text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    worshipSchedule: form.worshipSchedule.filter((_, i) => i !== idx),
                  })
                }
                aria-label="Remove schedule item"
                className="p-1.5 text-red-700 hover:bg-red-50 rounded justify-self-end cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
