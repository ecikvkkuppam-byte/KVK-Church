import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';

export function AdminContactMessages() {
  const { request } = useAdminApi();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    request('/api/admin/contact-messages')
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [request]);

  const handleDelete = async (id: string) => {
    await request(`/api/admin/contact-messages/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Contact Messages</h1>
        <p className="text-sm text-[#64748B]">Visitor inquiries submitted via the Contact page.</p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 bg-white border border-[#E2E8F0] rounded-xl text-sm text-[#64748B]">
          Loading messages...
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white border border-[#E2E8F0] rounded-xl text-center text-sm text-[#64748B]">
          No contact inquiries received yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((m) => (
            <div
              key={m.id}
              className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="text-xs text-[#64748B] tabular-nums">
                  <span className="font-semibold text-[#0F172A]">{m.name}</span>
                  {m.email ? ` · ${m.email}` : ''}
                  {m.phone ? ` · ${m.phone}` : ''}
                  {' · '}
                  {new Date(m.createdAt).toLocaleString()}
                </div>
                <p className="text-sm font-semibold text-[#17365D]">{m.subject}</p>
                <p className="text-sm text-[#0F172A] whitespace-pre-line">{m.message}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(m.id)}
                aria-label="Delete message"
                className="p-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
