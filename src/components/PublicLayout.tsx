import React from 'react';
import { Outlet } from 'react-router-dom';
import { LangCode } from '../utils/bilingual.ts';
import { PublicHeader } from './PublicHeader.tsx';
import { PublicFooter } from './PublicFooter.tsx';
import { AiCompanionModal } from './AiCompanionModal.tsx';

interface PublicLayoutProps {
  lang: LangCode;
}

export function PublicLayout({ lang }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#202938]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#17365D] focus:text-white focus:rounded-lg"
      >
        {lang === 'ta' ? 'முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்' : 'Skip to main content'}
      </a>
      <PublicHeader lang={lang} />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <PublicFooter lang={lang} />
      <AiCompanionModal lang={lang} />
    </div>
  );
}
