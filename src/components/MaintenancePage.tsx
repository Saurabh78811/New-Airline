import React, { useState } from 'react';
import { Globe, Moon, Plane, RefreshCw, Sun } from 'lucide-react';
import { AppLanguage } from '../types';

interface MaintenancePageProps {
  lang: AppLanguage;
  darkMode: boolean;
  onToggleLang: () => void;
  onToggleDarkMode: () => void;
}

const HANGAR_IMAGE_SRC = '/src/assets/images/aviation_hangar_maintenance_1798236386671.jpg';

const COPY = {
  hi: {
    brand: 'Airlines Content Replacer',
    kicker: 'Scheduled Maintenance · Airlines Content Replacer',
    headline: 'Yeh Website Abhi Under Maintenance Hai',
    description:
      'Behtar speed, naye improvements aur smooth performance ke liye is platform ko abhi temporarily pause rakha gaya hai. Kripya kuch samay baad dobara visit karein.',
    refreshBtn: 'Page Refresh Karo',
    safeNote: 'Aapke pehle se browser me save kiye gaye drafts bilkul safe hain.',
    switchLang: 'English',
    imgAlt: 'Modern commercial aircraft parked inside a bright aviation maintenance hangar',
    highlights: [
      {
        num: '01.',
        title: 'System Upgrades',
        body: 'Platform ki speed, PDF export stability aur core workflow ko improve kiya ja raha hai.',
      },
      {
        num: '02.',
        title: 'Local Drafts Safe',
        body: 'Aapke saved templates aur browser drafts delete nahi hue hain — sab surakshit hai.',
      },
      {
        num: '03.',
        title: 'Check Back Later',
        body: 'Maintenance complete hone ke baad yahin par poora workspace wapas available hoga.',
      },
    ],
    footerLeft: 'Airlines Content Replacer Pro · Made By Saurabh Verma',
    footerRight: 'Abhi maintenance mode me hai',
  },
  en: {
    brand: 'Airlines Content Replacer',
    kicker: 'Scheduled Maintenance · Airlines Content Replacer',
    headline: 'We Are Currently Under Maintenance',
    description:
      'This workspace is temporarily paused while we carry out scheduled updates and reliability improvements. Thank you for your patience — please check back soon.',
    refreshBtn: 'Refresh Page',
    safeNote: 'Any workspace drafts saved earlier remain safe in your browser.',
    switchLang: 'Hinglish',
    imgAlt: 'Modern commercial aircraft parked inside a bright aviation maintenance hangar',
    highlights: [
      {
        num: '01.',
        title: 'Scheduled Upgrades',
        body: 'Core performance, batch PDF export reliability, and interface polish are being updated.',
      },
      {
        num: '02.',
        title: 'Saved Drafts Safe',
        body: 'Existing templates and drafts stored locally in your browser remain completely untouched.',
      },
      {
        num: '03.',
        title: 'Returning Soon',
        body: 'Once maintenance is complete, the full content replacer workspace will return right here.',
      },
    ],
    footerLeft: 'Airlines Content Replacer Pro · Made By Saurabh Verma',
    footerRight: 'Temporarily unavailable for maintenance',
  },
};

export const MaintenancePage: React.FC<MaintenancePageProps> = ({
  lang,
  darkMode,
  onToggleLang,
  onToggleDarkMode,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const t = COPY[lang];

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-950 ring-1 ring-slate-200 sm:h-12 sm:w-12 dark:ring-slate-700">
              {!logoFailed ? (
                <img
                  src="/assets/aistudio/header-logo.webp"
                  alt="Saurabh Verma Logo"
                  width={48}
                  height={48}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="h-full w-full scale-[1.08] rounded-full object-cover"
                />
              ) : (
                <Plane className="h-5 w-5 text-amber-400" aria-hidden="true" />
              )}
            </span>
            <span className="truncate font-display text-sm font-bold tracking-tight text-[#0B2545] sm:text-base dark:text-white">
              {t.brand}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label="Switch language"
            >
              <Globe className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>{t.switchLang}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:py-20">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-slate-600 dark:text-slate-400">
              {t.kicker}
            </p>

            <h1 className="mt-4 max-w-xl text-balance font-display text-[clamp(2.15rem,4.2vw,3.4rem)] font-bold leading-[1.1] tracking-tight text-[#0B2545] dark:text-white">
              {t.headline}
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t.description}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#0B2545] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#133868] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:bg-amber-400 dark:text-[#0B2545] dark:hover:bg-amber-300"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{t.refreshBtn}</span>
              </button>
            </div>

            <p className="mt-5 text-sm text-slate-600 dark:text-slate-400">
              {t.safeNote}
            </p>

            <p className="mt-6 text-xs font-medium text-slate-600 dark:text-slate-400">
              Made By{' '}
              <span className="relative inline-block font-bold tracking-wide">
                <span className="bg-gradient-to-r from-sky-700 via-fuchsia-700 to-cyan-700 bg-clip-text text-transparent dark:from-cyan-300 dark:via-fuchsia-400 dark:to-sky-300">
                  Saurabh Verma
                </span>
                <span
                  aria-hidden="true"
                  className="animate-gradient-shimmer pointer-events-none absolute inset-0 select-none bg-gradient-to-r from-cyan-500 via-pink-500 to-amber-500 bg-clip-text text-transparent dark:from-amber-300 dark:via-pink-400 dark:to-cyan-300"
                >
                  Saurabh Verma
                </span>
              </span>
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:aspect-auto lg:h-full lg:min-h-[380px] dark:border-slate-800 dark:bg-slate-900">
              {!imgFailed ? (
                <img
                  src={HANGAR_IMAGE_SRC}
                  alt={t.imgAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B2545] via-slate-900 to-slate-800 p-8 text-center text-white">
                  <Plane className="h-12 w-12 text-amber-400" aria-hidden="true" />
                  <p className="mt-4 font-display text-lg font-semibold">
                    {t.brand}
                  </p>
                  <p className="mt-1 text-sm text-slate-300">
                    Under Maintenance
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <section
          aria-label="Maintenance information"
          className="mt-14 grid grid-cols-1 gap-8 border-t border-slate-200 pt-10 md:grid-cols-3 dark:border-slate-800"
        >
          {t.highlights.map((item) => (
            <div key={item.num}>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                <span className="mr-1.5 font-mono text-sm font-medium text-amber-600 tabular-nums dark:text-amber-400">
                  {item.num}
                </span>
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {item.body}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <p>{t.footerLeft}</p>
          <p>{t.footerRight}</p>
        </div>
      </footer>
    </div>
  );
};
