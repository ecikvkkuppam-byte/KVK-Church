import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';
import { getYouTubeThumbnailUrl, isValidYouTubeUrl } from '../../utils/youtube.ts';

export function AdminSermons() {
  const { request } = useAdminApi();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    request('/api/admin/sermons')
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
      speaker: '',
      sermonDate: new Date().toISOString().slice(0, 10),
      bibleReference: '',
      youtubeUrl: '',
      thumbnailUrl: '',
      category: 'Sunday Worship',
      primaryLanguage: 'ta',
      isFeatured: false,
      status: 'published',
      taTitle: '',
      taDesc: '',
      enTitle: '',
      enDesc: '',
    });
  };

  const startEdit = (s: any) => {
    const ta = s.translations?.find((t: any) => t.languageCode === 'ta') || {};
    const en = s.translations?.find((t: any) => t.languageCode === 'en') || {};
    setEditing({
      id: s.id,
      speaker: s.speaker,
      sermonDate: s.sermonDate,
      bibleReference: s.bibleReference,
      youtubeUrl: s.youtubeUrl,
      thumbnailUrl: s.thumbnailUrl || '',
      category: s.category,
      primaryLanguage: s.primaryLanguage,
      isFeatured: s.isFeatured,
      status: s.status,
      taTitle: ta.title || '',
      taDesc: ta.description || '',
      enTitle: en.title || '',
      enDesc: en.description || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidYouTubeUrl(editing.youtubeUrl)) {
      setError('Please enter a valid YouTube video or livestream URL.');
      return;
    }

    const translations = [];
    if (editing.taTitle.trim()) {
      translations.push({
        languageCode: 'ta',
        title: editing.taTitle,
        description: editing.taDesc,
      });
    }
    if (editing.enTitle.trim()) {
      translations.push({
        languageCode: 'en',
        title: editing.enTitle,
        description: editing.enDesc,
      });
    }
    if (translations.length === 0) {
      setError('Enter at least a Tamil or English sermon title.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        speaker: editing.speaker,
        sermonDate: editing.sermonDate,
        bibleReference: editing.bibleReference,
        youtubeUrl: editing.youtubeUrl,
        thumbnailUrl:
          editing.thumbnailUrl || getYouTubeThumbnailUrl(editing.youtubeUrl) || '',
        category: editing.category,
        primaryLanguage: editing.primaryLanguage,
        isFeatured: editing.isFeatured,
        status: editing.status,
        translations,
      };
      if (editing.id) {
        await request(`/api/admin/sermons/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await request('/api/admin/sermons', {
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
    await request(`/api/admin/sermons/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Sermon Management</h1>
          <p className="text-sm text-[#64748B]">
            Publish YouTube sermon videos with bilingual Tamil and English summaries.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Sermon</span>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Speaker</label>
              <input
                type="text"
                required
                value={editing.speaker}
                onChange={(e) => setEditing({ ...editing, speaker: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Sermon Date</label>
              <input
                type="date"
                required
                value={editing.sermonDate}
                onChange={(e) => setEditing({ ...editing, sermonDate: e.target.value })}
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
                placeholder="Matthew 5:14-16"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">
                YouTube Video or Livestream URL
              </label>
              <input
                type="url"
                required
                value={editing.youtubeUrl}
                onChange={(e) => setEditing({ ...editing, youtubeUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Category</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm bg-white"
              >
                <option value="Sunday Worship">Sunday Worship</option>
                <option value="Bible Study">Bible Study</option>
                <option value="Youth Message">Youth Message</option>
                <option value="Special Service">Special Service</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Primary Language
              </label>
              <select
                value={editing.primaryLanguage}
                onChange={(e) => setEditing({ ...editing, primaryLanguage: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm bg-white"
              >
                <option value="ta">Tamil</option>
                <option value="en">English</option>
                <option value="bilingual">Bilingual</option>
              </select>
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
            <label className="flex items-center gap-2 text-sm text-[#0F172A] pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isFeatured}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
              />
              <span>Featured on Homepage</span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-3 border-t border-[#E2E8F0]">
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[#17365D]">தமிழ் (Tamil)</h2>
              <input
                type="text"
                placeholder="Tamil Sermon Title"
                value={editing.taTitle}
                onChange={(e) => setEditing({ ...editing, taTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={4}
                placeholder="Tamil Summary"
                value={editing.taDesc}
                onChange={(e) => setEditing({ ...editing, taDesc: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>

            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[#17365D]">English</h2>
              <input
                type="text"
                placeholder="English Sermon Title"
                value={editing.enTitle}
                onChange={(e) => setEditing({ ...editing, enTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={4}
                placeholder="English Summary"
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
              {saving ? 'Saving...' : 'Save Sermon'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-[#64748B]">Loading sermons...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Title</th>
                  <th className="py-3 px-4 font-medium">Speaker</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((s) => {
                  const title =
                    s.translations?.find((t: any) => t.languageCode === 'en')?.title ||
                    s.translations?.[0]?.title;
                  return (
                    <tr key={s.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums">{s.sermonDate}</td>
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{title}</td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{s.speaker}</td>
                      <td className="py-3 px-4 text-xs capitalize">{s.status}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8F0] text-xs cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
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
