import React from 'react';
import { Link } from 'react-router-dom';
import { LangCode } from '../utils/bilingual.ts';
import { UI_STRINGS } from '../lib/i18n.ts';
import { useSite } from '../contexts/SiteContext.tsx';
import { ChurchLogo } from './ChurchLogo.tsx';

interface PublicFooterProps {
  lang: LangCode;
}

export function PublicFooter({ lang }: PublicFooterProps) {
  const { data } = useSite();
  const t = UI_STRINGS[lang];
  const s = data?.settings;

  const namePrimary =
    lang === 'ta'
      ? s?.churchNameTa || 'இ.சி.ஐ தூய மத்தேயு தேவாலயம்'
      : s?.churchNameEn || "E.C.I St. Matthew's Church";
  const nameSecondary =
    lang === 'ta'
      ? s?.churchNameEn || "E.C.I St. Matthew's Church"
      : s?.churchNameTa || 'இ.சி.ஐ தூய மத்தேயு தேவாலயம்';

  const address = lang === 'ta' ? s?.addressTa : s?.addressEn;
  const schedule = s?.worshipSchedule || [];

  return (
    <footer className="bg-[#17365D] text-[#FAF9F6] border-t border-[#C8A45D]/30 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & Address */}
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <ChurchLogo logoUrl={s?.logoUrl} alt={namePrimary} className="w-10 h-10" />
              <div>
                <h2 className="font-display text-lg font-semibold text-white leading-snug">
                  {namePrimary}
                </h2>
                <p className="text-xs text-[#C8A45D] mt-0.5">{nameSecondary}</p>
              </div>
            </div>
            <p className="text-sm text-white/80 leading-relaxed">
              {address || t.contact.notConfigured}
            </p>
            <div className="text-sm text-white/80 space-y-1">
              {s?.phone && (
                <p>
                  <span className="text-white/60">{t.contact.phoneLabel}: </span>
                  <a href={`tel:${s.phone}`} className="hover:underline tabular-nums">
                    {s.phone}
                  </a>
                </p>
              )}
              {s?.email && (
                <p>
                  <span className="text-white/60">{t.contact.emailLabel}: </span>
                  <a href={`mailto:${s.email}`} className="hover:underline">
                    {s.email}
                  </a>
                </p>
              )}
            </div>
          </div>

          {/* Worship Schedule */}
          <div>
            <h3 className="text-sm font-semibold text-[#C8A45D] tracking-wide mb-4">
              {t.sections.worshipSchedule}
            </h3>
            <ul className="space-y-2.5 text-sm text-white/85">
              {schedule.slice(0, 4).map((item, idx) => (
                <li key={idx} className="flex flex-col">
                  <span className="font-medium text-white">
                    {lang === 'ta' ? item.dayTa : item.dayEn}
                  </span>
                  <span className="text-xs text-white/70 tabular-nums">{item.time}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-[#C8A45D] tracking-wide mb-4">
              {lang === 'ta' ? 'விரைவு இணைப்புகள்' : 'Explore'}
            </h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <Link to={`/${lang}/about`} className="hover:text-white transition-colors">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link to={`/${lang}/sermons`} className="hover:text-white transition-colors">
                  {t.nav.sermons}
                </Link>
              </li>
              <li>
                <Link to={`/${lang}/events`} className="hover:text-white transition-colors">
                  {t.nav.events}
                </Link>
              </li>
              <li>
                <Link to={`/${lang}/ministries`} className="hover:text-white transition-colors">
                  {t.nav.ministries}
                </Link>
              </li>
              <li>
                <Link to={`/${lang}/devotion`} className="hover:text-white transition-colors">
                  {t.nav.devotion}
                </Link>
              </li>
              <li>
                <Link to={`/${lang}/prayer-request`} className="hover:text-white transition-colors">
                  {t.nav.prayer}
                </Link>
              </li>
              <li>
                <Link to={`/${lang}/member`} className="hover:text-white transition-colors">
                  {lang === 'ta' ? 'உறுப்பினர் குறிப்பேடு' : 'Member Notebook'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Connect & Staff Portal */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#C8A45D] tracking-wide">
              {lang === 'ta' ? 'இணையுங்கள்' : 'Connect'}
            </h3>
            <ul className="space-y-2 text-sm text-white/80">
              {s?.youtubeChannelUrl && (
                <li>
                  <a
                    href={s.youtubeChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white underline underline-offset-4"
                  >
                    YouTube Channel
                  </a>
                </li>
              )}
              {s?.facebookUrl && (
                <li>
                  <a
                    href={s.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white underline underline-offset-4"
                  >
                    Facebook
                  </a>
                </li>
              )}
              {s?.instagramUrl && (
                <li>
                  <a
                    href={s.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white underline underline-offset-4"
                  >
                    Instagram
                  </a>
                </li>
              )}
              <li>
                <Link to={`/${lang}/contact`} className="hover:text-white transition-colors">
                  {t.nav.contact}
                </Link>
              </li>
              <li className="pt-2 border-t border-white/10">
                <Link
                  to="/admin"
                  className="text-xs text-[#C8A45D] hover:text-white transition-colors"
                >
                  {t.nav.admin} Portal →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/70">
          <p>{t.common.copyright}</p>
          <div className="flex items-center gap-5">
            <Link to={`/${lang}/privacy-policy`} className="hover:text-white transition-colors">
              {t.common.privacyPolicy}
            </Link>
            <Link to={`/${lang}/terms-of-use`} className="hover:text-white transition-colors">
              {t.common.termsOfUse}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
