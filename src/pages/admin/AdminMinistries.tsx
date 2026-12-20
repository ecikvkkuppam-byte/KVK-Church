import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';

export function AdminMinistries() {
  const { request } = useAdminApi();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    request('/api/admin/ministries')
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
      slug: '',
      category: 'Sunday School',
      imageUrl: '/src/assets/images/fellowship_hall_gathering_1795321491103.jpg',
      scheduleEn: '',
      scheduleTa: '',
      status: 'published',
      sortOrder: items.length + 1,
      taTitle: '',
      taDesc: '',
      enTitle: '',
      enDesc: '',
    });
  };

  const startEdit = (m: any) => {
    const ta = m.translations?.find((t: any) => t.languageCode === 'ta') || {};
    const en = m.translations?.find((t: any) => t.languageCode === 'en') || {};
    setEditing({
      id: m.id,
      slug: m.slug,
      category: m.category,
      imageUrl: m.imageUrl || '',
      scheduleEn: m.scheduleEn || '',
      scheduleTa: m.scheduleTa || '',
      status: m.status,
      sortOrder: m.sortOrder || 0,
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
    if (!translations.length) {
      setError('Enter at least one title.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        slug: editing.slug,
        category: editing.category,
        imageUrl: editing.imageUrl,
        scheduleEn: editing.scheduleEn,
        scheduleTa: editing.scheduleTa,
        status: editing.status,
        sortOrder: Number(editing.sortOrder) || 0,
        translations,
      };
      if (editing.id) {
        await request(`/api/admin/ministries/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await request('/api/admin/ministries', {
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
    await request(`/api/admin/ministries/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Ministry Management</h1>
          <p className="text-sm text-[#64748B]">
            Update church ministries, schedules, imagery, and visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Ministry</span>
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Slug</label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Category</label>
              <input
                type="text"
                required
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Visibility</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm bg-white"
              >
                <option value="published">Published</option>
                <option value="draft">Hidden (Draft)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Image URL</label>
              <input
                type="text"
                value={editing.imageUrl}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Schedule (TA)</label>
              <input
                type="text"
                value={editing.scheduleTa}
                onChange={(e) => setEditing({ ...editing, scheduleTa: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Schedule (EN)</label>
              <input
                type="text"
                value={editing.scheduleEn}
                onChange={(e) => setEditing({ ...editing, scheduleEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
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
                rows={3}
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
                placeholder="English Title"
                value={editing.enTitle}
                onChange={(e) => setEditing({ ...editing, enTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={3}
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
              {saving ? 'Saving...' : 'Save Ministry'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-[#64748B]">Loading ministries...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Ministry</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((m) => {
                  const title =
                    m.translations?.find((t: any) => t.languageCode === 'en')?.title || m.category;
                  return (
                    <tr key={m.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{title}</td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{m.category}</td>
                      <td className="py-3 px-4 text-xs capitalize">{m.status}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8F0] text-xs cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(m.id)}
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
