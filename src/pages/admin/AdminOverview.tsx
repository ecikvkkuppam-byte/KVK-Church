import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAdminApi } from './useAdminApi.ts';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { canAccessAdminModule } from '../../utils/validation.ts';

export function AdminOverview() {
  const { request } = useAdminApi();
  const { profile } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    request('/api/admin/overview')
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [request]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-white border border-[#E2E8F0] animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const cards = [
    { label: 'Published Sermons', value: data?.publishedSermons ?? 0 },
    { label: 'Upcoming Events', value: data?.upcomingEvents ?? 0 },
    { label: 'Published Pages', value: data?.publishedPages ?? 0 },
    { label: 'Draft Content', value: data?.draftContent ?? 0 },
  ];

  if (data?.prayerRequests !== null && data?.prayerRequests !== undefined) {
    cards.push({ label: 'Prayer Requests', value: data.prayerRequests });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">
            Dashboard Overview
          </h1>
          <p className="text-sm text-[#64748B]">
            Manage bilingual Tamil & English church content and records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canAccessAdminModule(profile?.role, 'sermons') && (
            <Link
              to="/admin/sermons"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#17365D] text-white text-xs font-semibold hover:bg-[#102644]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Sermon</span>
            </Link>
          )}
          {canAccessAdminModule(profile?.role, 'events') && (
            <Link
              to="/admin/events"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Event</span>
            </Link>
          )}
          {canAccessAdminModule(profile?.role, 'devotionals') && (
            <Link
              to="/admin/devotionals"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Daily Verse</span>
            </Link>
          )}
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1.5"
          >
            <p className="text-xs font-medium text-[#64748B]">{c.label}</p>
            <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Administrative Activity */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-semibold text-[#0F172A]">Recent Content Updates</h2>
        </div>

        {!data?.recentUpdates?.length ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            No administrative actions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Action</th>
                  <th className="py-3 px-4 font-medium">Module</th>
                  <th className="py-3 px-4 font-medium">Staff</th>
                  <th className="py-3 px-4 font-medium text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {data.recentUpdates.map((log: any) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-medium text-[#0F172A]">{log.action}</td>
                    <td className="py-3 px-4 text-[#64748B]">{log.targetType}</td>
                    <td className="py-3 px-4 text-[#64748B]">{log.actorEmail || log.actorUid}</td>
                    <td className="py-3 px-4 text-right font-mono text-[#64748B] tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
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
