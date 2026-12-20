import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { LangCode } from '../utils/bilingual.ts';

export interface WorshipScheduleItem {
  dayEn: string;
  dayTa: string;
  time: string;
  locationEn: string;
  locationTa: string;
}

export interface ChurchSettings {
  churchNameEn: string;
  churchNameTa: string;
  taglineEn: string;
  taglineTa: string;
  logoUrl: string;
  defaultLanguage: LangCode;
  addressEn: string;
  addressTa: string;
  phone: string;
  email: string;
  whatsappNumber: string;
  googleMapsUrl: string;
  latitude?: number | null;
  longitude?: number | null;
  placeId?: string;
  youtubeChannelUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  pastorNameEn: string;
  pastorNameTa: string;
  pastorMessageEn: string;
  pastorMessageTa: string;
  seoTitleEn: string;
  seoTitleTa: string;
  seoDescriptionEn: string;
  seoDescriptionTa: string;
  worshipSchedule: WorshipScheduleItem[];
}

export interface PublicBootstrapData {
  settings: ChurchSettings;
  latestSermon: any | null;
  recentSermons: any[];
  upcomingEvents: any[];
  ministries: any[];
  dailyVerse: any | null;
}

interface SiteContextValue {
  data: PublicBootstrapData | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | undefined>(undefined);

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PublicBootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/public/bootstrap', { cache: 'no-store' });
      if (!res.ok) throw new Error('Unable to load church site data');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || 'Failed to load church data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return (
    <SiteContext.Provider value={{ data, loading, error, reload }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
