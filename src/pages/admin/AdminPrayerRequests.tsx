import React, { useEffect, useState } from 'react';
import { Lock, Trash2 } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';

export function AdminPrayerRequests() {
  const { request } = useAdminApi();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    request('/api/admin/prayer-requests')
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [request]);

  const updateStatus = async (id: string, status: string) => {
    await request(`/api/admin/prayer-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const handleDelete = async (id: string) => {
    await request(`/api/admin/prayer-requests/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">
            Prayer Request Management
          </h1>
          <p className="text-sm text-[#64748B]">
            Restricted access: confidential congregation prayer needs and retention controls.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17365D] bg-white border border-[#E2E8F0] px-3 py-1.5 rounded-lg">
          <Lock className="w-3.5 h-3.5" />
          <span>90-day retention policy</span>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 bg-white border border-[#E2E8F0] rounded-xl text-sm text-[#64748B]">
          Loading confidential prayer requests...
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white border border-[#E2E8F0] rounded-xl text-center text-sm text-[#64748B]">
          No prayer requests submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((pr) => (
            <div
              key={pr.id}
              className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-2 tabular-nums">
                  <span className="font-semibold text-[#0F172A]">
                    {pr.name || 'Anonymous'}
                  </span>
                  {pr.contact && (
                    <>
                      <span>·</span>
                      <span>{pr.contact}</span>
                    </>
                  )}
                  <span>·</span>
                  <span>Received: {new Date(pr.createdAt).toLocaleDateString()}</span>
                  {pr.deleteAfter && (
                    <>
                      <span>·</span>
                      <span>Retain until: {new Date(pr.deleteAfter).toLocaleDateString()}</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-line">
                  {pr.requestText}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={pr.status}
                  onChange={(e) => updateStatus(pr.id, e.target.value)}
                  aria-label="Update prayer request status"
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium bg-white"
                >
                  <option value="received">Received</option>
                  <option value="praying">Praying</option>
                  <option value="handled">Handled</option>
                  <option value="archived">Archived</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleDelete(pr.id)}
                  aria-label="Delete prayer request"
                  className="p-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
