import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { SiteProvider } from './contexts/SiteContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { HomePage } from './pages/public/HomePage.tsx';
import { AboutPage } from './pages/public/AboutPage.tsx';
import { SermonsPage } from './pages/public/SermonsPage.tsx';
import { SermonDetailPage } from './pages/public/SermonDetailPage.tsx';
import { EventsPage } from './pages/public/EventsPage.tsx';
import { EventDetailPage } from './pages/public/EventDetailPage.tsx';
import { MinistriesPage } from './pages/public/MinistriesPage.tsx';
import { DevotionPage } from './pages/public/DevotionPage.tsx';
import { DevotionDetailPage } from './pages/public/DevotionDetailPage.tsx';
import { PrayerRequestPage } from './pages/public/PrayerRequestPage.tsx';
import { ContactPage } from './pages/public/ContactPage.tsx';
import { Sanctuary3DPage } from './pages/public/Sanctuary3DPage.tsx';
import { CreativeStudioPage } from './pages/public/CreativeStudioPage.tsx';
import { MemberPortalPage } from './pages/public/MemberPortalPage.tsx';
import { PolicyPage } from './pages/public/PolicyPage.tsx';
import { NotFoundPage } from './pages/public/NotFoundPage.tsx';
import { AdminLayout } from './pages/admin/AdminLayout.tsx';
import { AdminOverview } from './pages/admin/AdminOverview.tsx';
import { AdminPages } from './pages/admin/AdminPages.tsx';
import { AdminSermons } from './pages/admin/AdminSermons.tsx';
import { AdminEvents } from './pages/admin/AdminEvents.tsx';
import { AdminMinistries } from './pages/admin/AdminMinistries.tsx';
import { AdminDevotionals } from './pages/admin/AdminDevotionals.tsx';
import { AdminPrayerRequests } from './pages/admin/AdminPrayerRequests.tsx';
import { AdminContactMessages } from './pages/admin/AdminContactMessages.tsx';
import { AdminMedia } from './pages/admin/AdminMedia.tsx';
import { AdminSettings } from './pages/admin/AdminSettings.tsx';
import { AdminUsers } from './pages/admin/AdminUsers.tsx';
import { LangCode } from './utils/bilingual.ts';

function renderBilingualPublicRoutes(lang: LangCode) {
  return (
    <Route path={`/${lang}`} element={<PublicLayout lang={lang} />}>
      <Route index element={<HomePage lang={lang} />} />
      <Route path="about" element={<AboutPage lang={lang} />} />
      <Route path="sermons" element={<SermonsPage lang={lang} />} />
      <Route path="sermons/:id" element={<SermonDetailPage lang={lang} />} />
      <Route path="events" element={<EventsPage lang={lang} />} />
      <Route path="events/:id" element={<EventDetailPage lang={lang} />} />
      <Route path="ministries" element={<MinistriesPage lang={lang} />} />
      <Route path="devotion" element={<DevotionPage lang={lang} />} />
      <Route path="devotion/:id" element={<DevotionDetailPage lang={lang} />} />
      <Route path="prayer-request" element={<PrayerRequestPage lang={lang} />} />
      <Route path="contact" element={<ContactPage lang={lang} />} />
      <Route path="sanctuary-3d" element={<Sanctuary3DPage lang={lang} />} />
      <Route path="studio" element={<CreativeStudioPage lang={lang} />} />
      <Route path="member" element={<MemberPortalPage lang={lang} />} />
      <Route path="privacy-policy" element={<PolicyPage lang={lang} slug="privacy-policy" />} />
      <Route path="terms-of-use" element={<PolicyPage lang={lang} slug="terms-of-use" />} />
      <Route path=":slug" element={<PolicyPage lang={lang} />} />
      <Route path="*" element={<NotFoundPage lang={lang} />} />
    </Route>
  );
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  return (
    <ErrorBoundary>
      {mapsQuotaExceeded && (
        <div
          role="status"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm flex items-center justify-center gap-4"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            className="px-2.5 py-1 rounded border border-amber-300 text-xs font-medium text-amber-950 hover:bg-amber-100 cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
      <AuthProvider>
        <SiteProvider>
          <BrowserRouter>
            <Routes>
              {/* Default Language Redirect (/ -> /ta) */}
              <Route path="/" element={<Navigate to="/ta" replace />} />

              {/* Bilingual Public Routes */}
              {renderBilingualPublicRoutes('ta')}
              {renderBilingualPublicRoutes('en')}

              {/* Separate Admin Dashboard Routes */}
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverview />} />
                <Route path="pages" element={<AdminPages />} />
                <Route path="sermons" element={<AdminSermons />} />
                <Route path="events" element={<AdminEvents />} />
                <Route path="ministries" element={<AdminMinistries />} />
                <Route path="devotionals" element={<AdminDevotionals />} />
                <Route path="prayer-requests" element={<AdminPrayerRequests />} />
                <Route path="contact-messages" element={<AdminContactMessages />} />
                <Route path="media" element={<AdminMedia />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="users" element={<AdminUsers />} />
              </Route>

              {/* Catch-all 404 */}
              <Route path="*" element={<NotFoundPage lang="ta" />} />
            </Routes>
          </BrowserRouter>
        </SiteProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
