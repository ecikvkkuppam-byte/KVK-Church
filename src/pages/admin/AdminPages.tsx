import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3 } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';

export function AdminPages() {
  const { request } = useAdminApi();
  const [pages, setPages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    request('/api/admin/pages')
      .then(setPages)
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
      pageType: 'standard',
      status: 'draft',
      taTitle: '',
      taContent: '',
      taSeoTitle: '',
      taSeoDesc: '',
      enTitle: '',
      enContent: '',
      enSeoTitle: '',
      enSeoDesc: '',
    });
  };

  const startEdit = (p: any) => {
    const ta = p.translations?.find((t: any) => t.languageCode === 'ta') || {};
    const en = p.translations?.find((t: any) => t.languageCode === 'en') || {};
    setEditing({
      id: p.id,
      slug: p.slug,
      pageType: p.pageType,
      status: p.status,
      taTitle: ta.title || '',
      taContent: ta.content || '',
      taSeoTitle: ta.seoTitle || '',
      taSeoDesc: ta.seoDescription || '',
      enTitle: en.title || '',
      enContent: en.content || '',
      enSeoTitle: en.seoTitle || '',
      enSeoDesc: en.seoDescription || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const translations = [];
      if (editing.taTitle.trim()) {
        translations.push({
          languageCode: 'ta',
          title: editing.taTitle,
          content: editing.taContent,
          seoTitle: editing.taSeoTitle,
          seoDescription: editing.taSeoDesc,
        });
      }
      if (editing.enTitle.trim()) {
        translations.push({
          languageCode: 'en',
          title: editing.enTitle,
          content: editing.enContent,
          seoTitle: editing.enSeoTitle,
          seoDescription: editing.enSeoDesc,
        });
      }

      const payload = {
        slug: editing.slug,
        pageType: editing.pageType,
        status: editing.status,
        translations,
      };
      if (editing.id) {
        await request(`/api/admin/pages/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await request('/api/admin/pages', {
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
    await request(`/api/admin/pages/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Page Management</h1>
          <p className="text-sm text-[#64748B]">
            Edit bilingual Tamil and English pages, drafts, and SEO metadata.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Page</span>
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
                placeholder="about"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Type</label>
              <select
                value={editing.pageType}
                onChange={(e) => setEditing({ ...editing, pageType: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm bg-white"
              >
                <option value="standard">Standard</option>
                <option value="about">About</option>
                <option value="policy">Policy</option>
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
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-[#E2E8F0]">
            {/* Tamil */}
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#17365D]">தமிழ் (Tamil Version)</h2>
              <input
                type="text"
                placeholder="Tamil Title"
                value={editing.taTitle}
                onChange={(e) => setEditing({ ...editing, taTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={6}
                placeholder="Tamil Content"
                value={editing.taContent}
                onChange={(e) => setEditing({ ...editing, taContent: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <input
                type="text"
                placeholder="Tamil SEO Title"
                value={editing.taSeoTitle}
                onChange={(e) => setEditing({ ...editing, taSeoTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs"
              />
              <input
                type="text"
                placeholder="Tamil SEO Description"
                value={editing.taSeoDesc}
                onChange={(e) => setEditing({ ...editing, taSeoDesc: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs"
              />
            </div>

            {/* English */}
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#17365D]">English Version</h2>
              <input
                type="text"
                placeholder="English Title"
                value={editing.enTitle}
                onChange={(e) => setEditing({ ...editing, enTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <textarea
                rows={6}
                placeholder="English Content"
                value={editing.enContent}
                onChange={(e) => setEditing({ ...editing, enContent: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <input
                type="text"
                placeholder="English SEO Title"
                value={editing.enSeoTitle}
                onChange={(e) => setEditing({ ...editing, enSeoTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs"
              />
              <input
                type="text"
                placeholder="English SEO Description"
                value={editing.enSeoDesc}
                onChange={(e) => setEditing({ ...editing, enSeoDesc: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Page'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-[#64748B]">Loading pages...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Slug</th>
                  <th className="py-3 px-4 font-medium">Translations</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono text-xs font-medium">/{p.slug}</td>
                    <td className="py-3 px-4 text-xs text-[#475569]">
                      {(p.translations || []).map((t: any) => t.languageCode.toUpperCase()).join(' / ')}
                    </td>
                    <td className="py-3 px-4 text-xs capitalize">{p.status}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8F0] text-xs hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
