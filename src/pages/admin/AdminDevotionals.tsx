import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';

export function AdminDevotionals() {
  const { request } = useAdminApi();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    request('/api/admin/devotionals')
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [request]);

  const startNew = () => {
    setEditing({
      id: null,
      publicationDate: new Date().toISOString().slice(0, 10),
      bibleReference: '',
      isDailyVerse: true,
      status: 'published',
      taTitle: '',
      taContent: '',
      enTitle: '',
      enContent: '',
    });
  };

  const startEdit = (d: any) => {
    const ta = d.translations?.find((t: any) => t.languageCode === 'ta') || {};
    const en = d.translations?.find((t: any) => t.languageCode === 'en') || {};
    setEditing({
      id: d.id,
      publicationDate: d.publicationDate,
      bibleReference: d.bibleReference,
      isDailyVerse: d.isDailyVerse,
      status: d.status,
      taTitle: ta.title || '',
      taContent: ta.content || '',
      enTitle: en.title || '',
      enContent: en.content || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const translations = [];
    if (editing.taTitle.trim()) {
      translations.push({
        languageCode: 'ta',
        title: editing.taTitle,
        content: editing.taContent,
      });
    }
    if (editing.enTitle.trim()) {
      translations.push({
        languageCode: 'en',
        title: editing.enTitle,
        content: editing.enContent,
      });
    }
    if (!translations.length) {
      setError('Enter at least one language title and content.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        publicationDate: editing.publicationDate,
        bibleReference: editing.bibleReference,
        isDailyVerse: editing.isDailyVerse,
        status: editing.status,
        translations,
      };
      if (editing.id) {
        await request(`/api/admin/devotionals/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await request('/api/admin/devotionals', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setEditing(null);
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await request(`/api/admin/devotionals/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">
            Devotional & Daily Verse Management
          </h1>
          <p className="text-sm text-[#64748B]">
            Publish daily Bible verses and bilingual spiritual devotionals.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Devotional</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Publication Date
              </label>
              <input
                type="date"
                required
                value={editing.publicationDate}
                onChange={(e) => setEditing({ ...editing, publicationDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Bible Reference
              </label>
              <input
                type="text"
                required
                value={editing.bibleReference}
                onChange={(e) => setEditing({ ...editing, bibleReference: e.target.value })}
                placeholder="Psalm 23:1-3"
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
                <option value="published">Published</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-[#0F172A] pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isDailyVerse}
                onChange={(e) => setEditing({ ...editing, isDailyVerse: e.target.checked })}
              />
              <span>Daily Verse Highlight</span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-3 border-t border-[#E2E8F0]">
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[#17365D]">தமிழ் (Tamil)</h2>
              <input
                type="text"
                placeholder="Tamil Title"
                value={editing.taTitle}
                onChange={(e) => setEditing({ ...editing, taTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={5}
                placeholder="Tamil Devotional & Verse Text"
                value={editing.taContent}
                onChange={(e) => setEditing({ ...editing, taContent: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[#17365D]">English</h2>
              <input
                type="text"
                placeholder="English Title"
                value={editing.enTitle}
                onChange={(e) => setEditing({ ...editing, enTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={5}
                placeholder="English Devotional & Verse Text"
                value={editing.enContent}
                onChange={(e) => setEditing({ ...editing, enContent: e.target.value })}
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
              {saving ? 'Saving...' : 'Save Devotional'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-[#64748B]">Loading devotionals...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Title</th>
                  <th className="py-3 px-4 font-medium">Scripture</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((d) => {
                  const title =
                    d.translations?.find((t: any) => t.languageCode === 'en')?.title ||
                    d.translations?.[0]?.title;
                  return (
                    <tr key={d.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums">
                        {d.publicationDate}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{title}</td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{d.bibleReference}</td>
                      <td className="py-3 px-4 text-xs capitalize">
                        {d.status}
                        {d.isDailyVerse ? ' · Daily Verse' : ''}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(d)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8F0] text-xs cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(d.id)}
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
