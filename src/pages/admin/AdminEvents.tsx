import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';
import { useSite } from '../../contexts/SiteContext.tsx';

function toLocalDateTimeInput(value: string | Date | null | undefined): string {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function AdminEvents() {
  const { request } = useAdminApi();
  const { reload: reloadPublicSite } = useSite();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    request('/api/admin/events')
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [request]);

  const startNew = () => {
    setSuccessMsg(null);
    setError(null);
    setEditing({
      id: null,
      startAt: toLocalDateTimeInput(new Date()),
      endAt: '',
      venue: '',
      mapsUrl: '',
      bannerUrl: '/src/assets/images/church_sanctuary_hero_1796538913140.jpg',
      registrationUrl: '',
      status: 'published',
      taTitle: '',
      taDesc: '',
      enTitle: '',
      enDesc: '',
    });
  };

  const startEdit = (ev: any) => {
    setSuccessMsg(null);
    setError(null);
    const ta = ev.translations?.find((t: any) => t.languageCode === 'ta') || {};
    const en = ev.translations?.find((t: any) => t.languageCode === 'en') || {};
    setEditing({
      id: ev.id,
      startAt: toLocalDateTimeInput(ev.startAt),
      endAt: ev.endAt ? toLocalDateTimeInput(ev.endAt) : '',
      venue: ev.venue,
      mapsUrl: ev.mapsUrl || '',
      bannerUrl: ev.bannerUrl || '',
      registrationUrl: ev.registrationUrl || '',
      status: ev.status,
      taTitle: ta.title || '',
      taDesc: ta.description || '',
      enTitle: en.title || '',
      enDesc: en.description || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const translations = [];
    if (editing.taTitle.trim()) {
      translations.push({ languageCode: 'ta', title: editing.taTitle, description: editing.taDesc });
    }
    if (editing.enTitle.trim()) {
      translations.push({ languageCode: 'en', title: editing.enTitle, description: editing.enDesc });
    }
    if (translations.length === 0) {
      setError('Enter at least one title.');
      return;
    }

    setSaving(true);
    setSuccessMsg(null);
    try {
      const startDate = new Date(editing.startAt);
      const endDate = editing.endAt ? new Date(editing.endAt) : null;
      const payload = {
        startAt: Number.isNaN(startDate.getTime()) ? editing.startAt : startDate.toISOString(),
        endAt: endDate && !Number.isNaN(endDate.getTime()) ? endDate.toISOString() : '',
        venue: editing.venue,
        mapsUrl: editing.mapsUrl,
        bannerUrl: editing.bannerUrl,
        registrationUrl: editing.registrationUrl,
        status: editing.status,
        translations,
      };
      if (editing.id) {
        await request(`/api/admin/events/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await request('/api/admin/events', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      const savedStatus = editing.status;
      setEditing(null);
      load();
      await reloadPublicSite();
      setSuccessMsg(
        savedStatus === 'draft'
          ? 'Event saved as Draft. Set Status to "Published (Upcoming)" for it to appear on the public website.'
          : 'Event saved and published to the live website.'
      );
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await request(`/api/admin/events/${id}`, { method: 'DELETE' });
      load();
      await reloadPublicSite();
    } catch (err: any) {
      setError(err.message || 'Failed to delete event.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Event Management</h1>
          <p className="text-sm text-[#64748B]">
            Create, publish, and archive church events with bilingual announcements.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Event</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <Link to="/en/events" className="text-xs font-semibold underline hover:text-emerald-950">
            View Events Page →
          </Link>
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Start Date & Time</label>
              <input
                type="datetime-local"
                required
                value={editing.startAt}
                onChange={(e) => setEditing({ ...editing, startAt: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Venue</label>
              <input
                type="text"
                required
                value={editing.venue}
                onChange={(e) => setEditing({ ...editing, venue: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Status</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm bg-white"
              >
                <option value="draft">Draft</option>
                <option value="published">Published (Upcoming)</option>
                <option value="archived">Archived (Past Event)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Banner URL</label>
              <input
                type="text"
                value={editing.bannerUrl}
                onChange={(e) => setEditing({ ...editing, bannerUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Registration URL (Optional)
              </label>
              <input
                type="url"
                value={editing.registrationUrl}
                onChange={(e) => setEditing({ ...editing, registrationUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Google Maps URL (Optional)
              </label>
              <input
                type="url"
                value={editing.mapsUrl}
                onChange={(e) => setEditing({ ...editing, mapsUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-3 border-t border-[#E2E8F0]">
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[#17365D]">தமிழ் (Tamil)</h2>
              <input
                type="text"
                placeholder="Tamil Event Title"
                value={editing.taTitle}
                onChange={(e) => setEditing({ ...editing, taTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={4}
                placeholder="Tamil Description"
                value={editing.taDesc}
                onChange={(e) => setEditing({ ...editing, taDesc: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[#17365D]">English</h2>
              <input
                type="text"
                placeholder="English Event Title"
                value={editing.enTitle}
                onChange={(e) => setEditing({ ...editing, enTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={4}
                placeholder="English Description"
                value={editing.enDesc}
                onChange={(e) => setEditing({ ...editing, enDesc: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Event'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-[#64748B]">Loading events...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Start</th>
                  <th className="py-3 px-4 font-medium">Title</th>
                  <th className="py-3 px-4 font-medium">Venue</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((ev) => {
                  const title =
                    ev.translations?.find((t: any) => t.languageCode === 'en')?.title ||
                    ev.translations?.[0]?.title;
                  return (
                    <tr key={ev.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums">
                        {new Date(ev.startAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{title}</td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{ev.venue}</td>
                      <td className="py-3 px-4 text-xs capitalize">{ev.status}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(ev)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8F0] text-xs cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-xs text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
