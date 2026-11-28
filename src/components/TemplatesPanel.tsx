import React, { useState } from 'react';
import { BookmarkPlus, FileText, Trash2 } from 'lucide-react';
import { AppLanguage, SavedWorkspacePreset } from '../types';
import { STARTER_TEMPLATES, StarterContentTemplate } from '../data/presets';

interface TemplatesPanelProps {
  lang: AppLanguage;
  savedPresets: SavedWorkspacePreset[];
  onLoadStarter: (tpl: StarterContentTemplate) => void;
  onSaveCurrentPreset: (name: string) => void;
  onLoadSavedPreset: (preset: SavedWorkspacePreset) => void;
  onDeleteSavedPreset: (id: string) => void;
}

export const TemplatesPanel: React.FC<TemplatesPanelProps> = ({
  lang,
  savedPresets,
  onLoadStarter,
  onSaveCurrentPreset,
  onLoadSavedPreset,
  onDeleteSavedPreset,
}) => {
  const [presetName, setPresetName] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    onSaveCurrentPreset(presetName.trim());
    setPresetName('');
  };

  return (
    <div className="space-y-8">
      {/* Save current workspace as reusable preset */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {lang === 'hi' ? 'Apna Current Setup Preset Save Karo' : 'Save Current Setup as Preset'}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {lang === 'hi'
            ? 'Content, source rules, emoji settings aur PDF styling browser me save ho jaayenge.'
            : 'Saves your current content, source rules, emoji config, and PDF styling locally in your browser.'}
        </p>

        <form onSubmit={handleSave} className="mt-4 flex flex-wrap gap-2.5">
          <input
            type="text"
            aria-label={lang === 'hi' ? 'Preset ka naam' : 'Preset name'}
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder={lang === 'hi' ? 'Preset ka naam (e.g. Baggage Policy Template)' : 'Preset name (e.g. Baggage Policy Template)'}
            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#0B2545] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={!presetName.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B2545] px-4 py-2 text-sm font-semibold text-white hover:bg-[#133868] disabled:opacity-50 cursor-pointer dark:bg-amber-400 dark:text-[#0B2545]"
          >
            <BookmarkPlus className="h-4 w-4" />
            {lang === 'hi' ? 'Save Preset' : 'Save Preset'}
          </button>
        </form>

        {savedPresets.length > 0 && (
          <div className="mt-5 divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {savedPresets.map((preset) => (
              <div
                key={preset.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {preset.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {preset.sourceConfig.primaryName || 'No source'}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Saved {new Date(preset.updatedAt).toLocaleDateString()}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadSavedPreset(preset)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedPreset(preset.id)}
                    aria-label={`Delete ${preset.name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Built-in Starter Templates */}
      <section>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {lang === 'hi' ? 'Ready-to-Use Aviation Templates' : 'Starter Aviation Content Templates'}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {lang === 'hi'
            ? 'Ek click me sample template load karke testing ya kaam shuru karo (spintax aur IATA codes ke saath).'
            : 'Load a pre-configured template with markdown formatting, IATA codes, domains, and spintax variations.'}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {STARTER_TEMPLATES.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <FileText className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  <span>{tpl.sourceName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tpl.iataCode}</span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {tpl.label}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {tpl.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLoadStarter(tpl)}
                className="mt-4 w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0B2545] transition-colors hover:bg-amber-400 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-amber-400 dark:hover:text-[#0B2545]"
              >
                {lang === 'hi' ? 'Template Load Karo' : 'Use This Template'}
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
