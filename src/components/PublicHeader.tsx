import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, User, X } from 'lucide-react';
import { LangCode, switchLanguagePath } from '../utils/bilingual.ts';
import { UI_STRINGS } from '../lib/i18n.ts';
import { useSite } from '../contexts/SiteContext.tsx';
import { ChurchLogo } from './ChurchLogo.tsx';

interface PublicHeaderProps {
  lang: LangCode;
}

export function PublicHeader({ lang }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data } = useSite();
  const t = UI_STRINGS[lang];
  const settings = data?.settings;

  const churchName =
    lang === 'ta'
      ? settings?.churchNameTa || 'ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்'
      : settings?.churchNameEn || "E.C.I St. Matthew's Church";

  const navItems = [
    { to: `/${lang}`, label: t.nav.home, end: true },
    { to: `/${lang}/about`, label: lang === 'ta' ? 'சபை பற்றி' : t.nav.about },
    { to: `/${lang}/sermons`, label: t.nav.sermons },
    { to: `/${lang}/events`, label: t.nav.events },
    { to: `/${lang}/ministries`, label: t.nav.ministries },
    { to: `/${lang}/devotion`, label: lang === 'ta' ? 'தியானம்' : t.nav.devotion },
    { to: `/${lang}/contact`, label: lang === 'ta' ? 'தொடர்பு' : t.nav.contact },
  ];

  const handleLangSwitch = (target: LangCode) => {
    const nextPath = switchLanguagePath(pathname, target);
    setMobileOpen(false);
    navigate(nextPath);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-5 h-16 flex items-center justify-between gap-2">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to={`/${lang}`}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17365D] rounded-md"
        >
          <ChurchLogo logoUrl={settings?.logoUrl} alt={churchName} className="w-8 h-8" />
          <span className="font-display text-[13px] font-semibold text-[#17365D] tracking-tight whitespace-nowrap shrink-0">
            {churchName}
          </span>
        </Link>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav
          aria-label={lang === 'ta' ? 'முதன்மை வழிசெலுத்தல்' : 'Primary Navigation'}
          className="hidden xl:flex items-center gap-2.5 text-[12px] font-medium text-[#202938]"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#17365D] border-[#C8A45D] font-semibold'
                    : 'text-[#6B7280] border-transparent hover:text-[#17365D]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Language Switcher, Member Notebook & Primary CTA */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="hidden sm:flex items-center p-0.5 bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg"
            role="group"
            aria-label={lang === 'ta' ? 'மொழி மாற்றம்' : 'Language switcher'}
          >
            <button
              type="button"
              onClick={() => handleLangSwitch('ta')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'ta'
                  ? 'bg-[#17365D] text-white'
                  : 'text-[#6B7280] hover:text-[#202938]'
              }`}
            >
              தமிழ்
            </button>
            <button
              type="button"
              onClick={() => handleLangSwitch('en')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#17365D] text-white'
                  : 'text-[#6B7280] hover:text-[#202938]'
              }`}
            >
              EN
            </button>
          </div>

          <Link
            to={`/${lang}/member`}
            aria-label={lang === 'ta' ? 'உறுப்பினர் குறிப்பேடு' : 'Member Notebook'}
            title={lang === 'ta' ? 'உறுப்பினர் குறிப்பேடு' : 'Member Notebook'}
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E7EB] text-[#17365D] hover:bg-[#FAF9F6] transition-colors shrink-0"
          >
            <User className="w-4 h-4" />
          </Link>

          <Link
            to={`/${lang}/prayer-request`}
            className="hidden sm:inline-flex items-center justify-center px-2.5 py-2 text-xs font-semibold text-white bg-[#17365D] hover:bg-[#102644] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            {t.nav.prayer}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.menu}
            className="xl:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E5E7EB] text-[#17365D] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Accessible Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#E5E7EB] bg-[#FFFFFF] px-4 py-4 space-y-2">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
            <span className="text-xs font-medium text-[#6B7280]">
              {lang === 'ta' ? 'மொழி / Language' : 'Language / மொழி'}
            </span>
            <div className="flex items-center gap-1 p-1 bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg">
              <button
                type="button"
                onClick={() => handleLangSwitch('ta')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md min-h-[36px] ${
                  lang === 'ta' ? 'bg-[#17365D] text-white' : 'text-[#202938]'
                }`}
              >
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => handleLangSwitch('en')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md min-h-[36px] ${
                  lang === 'en' ? 'bg-[#17365D] text-white' : 'text-[#202938]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <nav className="flex flex-col space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] flex items-center ${
                    isActive
                      ? 'bg-[#17365D]/10 text-[#17365D] font-semibold'
                      : 'text-[#202938] hover:bg-[#FAF9F6]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to={`/${lang}/member`}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] flex items-center ${
                  isActive
                    ? 'bg-[#17365D]/10 text-[#17365D] font-semibold'
                    : 'text-[#202938] hover:bg-[#FAF9F6]'
                }`
              }
            >
              {lang === 'ta' ? 'உறுப்பினர் குறிப்பேடு' : 'Member Notebook'}
            </NavLink>
            <Link
              to={`/${lang}/prayer-request`}
              onClick={() => setMobileOpen(false)}
              className="mt-2 px-4 py-3 rounded-lg bg-[#17365D] text-white text-sm font-semibold text-center min-h-[44px] flex items-center justify-center"
            >
              {t.nav.prayer}
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-lg text-xs font-medium text-[#6B7280] hover:text-[#17365D] min-h-[44px] flex items-center"
            >
              {t.nav.admin}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
