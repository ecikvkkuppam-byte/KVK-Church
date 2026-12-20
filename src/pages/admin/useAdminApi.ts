import { useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext.tsx';

export function useAdminApi() {
  const { getIdToken } = useAuth();

  const request = useCallback(
    async <T = any>(url: string, options: RequestInit = {}): Promise<T> => {
      const token = await getIdToken();
      if (!token) throw new Error('Not authenticated.');

      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || `Request failed (${res.status})`);
      }
      return json as T;
    },
    [getIdToken]
  );

  return { request };
}
