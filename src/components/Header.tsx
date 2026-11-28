import React from 'react';

interface HeaderProps {
  brand: string;
  navLabels: {
    editor: string;
    directory: string;
    templates: string;
    results: string;
  };
  primaryCta: string;
  activeView: 'workspace' | 'results' | 'templates';
  onSelectView: (view: 'workspace' | 'results' | 'templates', scrollId?: string) => void;
  onGenerate: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  brand,
  navLabels,
  primaryCta,
  activeView,
  onSelectView,
  onGenerate,
}) => {
  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('workspace');
          }}
          className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[#0B2545] whitespace-nowrap shrink-0 dark:text-white"
        >
          <span className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-950 ring-1 ring-slate-200 dark:ring-slate-700">
            <img
              src="/assets/aistudio/Neon_Saurabh_Verma_Developer_Badge_3d0bf804.png"
              alt="Saurabh Verma Logo"
              className="h-full w-full scale-[1.08] rounded-full object-cover"
            />
          </span>
          <span className="flex flex-col leading-tight">
            <span>{brand}</span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Made By{' '}
              <span className="animate-gradient-shimmer bg-gradient-to-r from-sky-500 via-fuchsia-500 to-cyan-400 bg-clip-text font-bold tracking-wide text-transparent drop-shadow-[0_0_8px_rgba(56,189,248,0.45)] dark:from-cyan-300 dark:via-fuchsia-400 dark:to-sky-300 dark:drop-shadow-[0_0_10px_rgba(192,132,252,0.55)]">
                Saurabh Verma
              </span>
            </span>
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => onSelectView('workspace', 'editor-section')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-950 dark:hover:text-white ${
              activeView === 'workspace' ? 'text-[#0B2545] underline underline-offset-8 decoration-2 decoration-amber-500 dark:text-white' : ''
            }`}
          >
            {navLabels.editor}
          </button>
          <button
            type="button"
            onClick={() => onSelectView('workspace', 'directory-section')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            {navLabels.directory}
          </button>
          <button
            type="button"
            onClick={() => onSelectView('templates')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-950 dark:hover:text-white ${
              activeView === 'templates' ? 'text-[#0B2545] underline underline-offset-8 decoration-2 decoration-amber-500 dark:text-white' : ''
            }`}
          >
            {navLabels.templates}
          </button>
          <button
            type="button"
            onClick={() => onSelectView('results')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-950 dark:hover:text-white ${
              activeView === 'results' ? 'text-[#0B2545] underline underline-offset-8 decoration-2 decoration-amber-500 dark:text-white' : ''
            }`}
          >
            {navLabels.results}
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onGenerate}
            className="whitespace-nowrap shrink-0 cursor-pointer rounded-lg bg-[#0B2545] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#133868] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:bg-amber-400 dark:text-[#0B2545] dark:hover:bg-amber-300"
          >
            {primaryCta}
          </button>
        </div>
      </div>
    </header>
  );
};
