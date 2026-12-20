import React, { useEffect, useState } from 'react';
import { useAdminApi } from './useAdminApi.ts';
import { useAuth } from '../../contexts/AuthContext.tsx';

export function AdminUsers() {
  const { request } = useAdminApi();
  const { profile } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    Promise.all([request('/api/admin/users'), request('/api/admin/audit-logs')])
      .then(([u, l]) => {
        setUsers(u);
        setLogs(l);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [request]);

  const updateUser = async (id: string, patch: { role?: string; isActive?: boolean }) => {
    setError(null);
    try {
      await request(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0F172A]">
          User & Role Management
        </h1>
        <p className="text-sm text-[#64748B]">
          Assign Super Admin, Content Editor, and Prayer Manager roles and review audit logs.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-[#64748B]">Loading staff users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Staff Member</th>
                  <th className="py-3 px-4 font-medium">Email</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {users.map((u) => {
                  const isSelf = u.id === profile?.id;
                  return (
                    <tr key={u.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-medium text-[#0F172A]">
                        {u.displayName} {isSelf ? '(You)' : ''}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{u.email}</td>
                      <td className="py-3 px-4">
                        <select
                          disabled={isSelf}
                          value={u.role}
                          onChange={(e) => updateUser(u.id, { role: e.target.value })}
                          aria-label={`Role for ${u.email}`}
                          className="px-2.5 py-1 rounded border border-[#E2E8F0] text-xs bg-white disabled:opacity-60"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="content_editor">Content Editor</option>
                          <option value="prayer_manager">Prayer Manager</option>
                          <option value="viewer">Viewer (No Admin Access)</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                            className="px-3 py-1 rounded border border-[#E2E8F0] text-xs font-medium hover:bg-slate-50 cursor-pointer"
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit Logs */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-semibold text-[#0F172A]">Administrative Audit Log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Target</th>
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 px-4 font-medium text-[#0F172A]">{l.action}</td>
                  <td className="py-2.5 px-4 text-[#64748B]">{l.targetType}</td>
                  <td className="py-2.5 px-4 text-[#64748B]">{l.actorEmail || l.actorUid}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#64748B] tabular-nums">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
