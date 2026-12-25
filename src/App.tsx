import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Globe, Moon, RotateCcw, Sparkles, Sun } from 'lucide-react';
import {
  AirlineEntry,
  AppLanguage,
  EmojiConfig,
  ExtraReplaceRule,
  FaqConfig,
  FormatConfig,
  GeneratedVersion,
  PdfConfig,
  SavedWorkspacePreset,
  SourceMatchConfig,
} from './types';
import {
  INITIAL_AIRLINES,
  STARTER_TEMPLATES,
  StarterContentTemplate,
  UI_COPY,
} from './data/presets';
import {
  combineContentWithFaq,
  countSourceMatches,
  generateVersionForAirline,
  markdownToHtml,
  stripMarkdownToPlain,
} from './utils/replacer';
import { Header } from './components/Header';
import { EditorPanel } from './components/EditorPanel';
import { DirectoryPanel } from './components/DirectoryPanel';
import { FormattedPreview } from './components/FormattedPreview';
import { MaintenancePage } from './components/MaintenancePage';

const MAINTENANCE_MODE: boolean = true;

const TemplatesPanel = lazy(() =>
  import('./components/TemplatesPanel').then((m) => ({ default: m.TemplatesPanel }))
);
const ResultsPanel = lazy(() =>
  import('./components/ResultsPanel').then((m) => ({ default: m.ResultsPanel }))
);

const DRAFT_STORAGE_KEY = 'acr_pro_draft_v1';
const PRESETS_STORAGE_KEY = 'acr_pro_presets_v1';
const PREFS_STORAGE_KEY = 'acr_pro_prefs_v1';

const DEFAULT_SOURCE: SourceMatchConfig = {
  primaryName: 'Delta Air Lines',
  shortName: 'Delta',
  iataCode: 'DL',
  domain: 'delta.com',
  wholeWord: true,
  caseSensitive: false,
  preserveCase: true,
  enableSpintax: true,
};

const DEFAULT_EMOJI: EmojiConfig = {
  mode: 'keep',
  pairs: [{ id: 'ep-1', from: '', to: '' }],
  replaceAllWith: '',
  rotationPool: '✈️ 🛫 🛬 🎫 🌍',
  stripToTextLabels: false,
  dedupeConsecutive: true,
  applyScope: 'both',
};

const DEFAULT_FORMAT: FormatConfig = {
  font: 'helvetica',
  size: 11,
  titleSize: 16,
  align: 'left',
};

const DEFAULT_PDF: PdfConfig = {
  fileName: '',
  paperSize: 'a4',
  orientation: 'portrait',
  template: 'executive',
  accentColor: '#0B2545',
  bodyColor: '#1E293B',
  pageBgColor: '#FFFFFF',
  marginPreset: 'normal',
  lineSpacing: 'normal',
  includeHeader: true,
  includeFooter: true,
  customFooterText: '',
  includeToc: true,
  pageBorder: false,
  watermarkText: '',
  image: null,
};

const DEFAULT_FAQ: FaqConfig = {
  enabled: false,
  heading: 'Frequently Asked Questions',
  style: 'qa-bold',
  items: [{ id: 'faq-1', question: '', answer: '' }],
};

function MaintenanceShell() {
  const [lang, setLang] = useState<AppLanguage>('hi');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [prefsLoaded, setPrefsLoaded] = useState<boolean>(false);

  useEffect(() => {
    try {
      const prefsRaw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (prefsRaw) {
        const prefs = JSON.parse(prefsRaw);
        if (prefs.lang === 'en' || prefs.lang === 'hi') setLang(prefs.lang);
        if (typeof prefs.darkMode === 'boolean') setDarkMode(prefs.darkMode);
      }
    } catch {
      // Ignore corrupted localStorage
    } finally {
      setPrefsLoaded(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ lang, darkMode }));
    } catch {
      // Ignore quota errors
    }
  }, [lang, darkMode, prefsLoaded]);

  return (
    <MaintenancePage
      lang={lang}
      darkMode={darkMode}
      onToggleLang={() => setLang((l) => (l === 'hi' ? 'en' : 'hi'))}
      onToggleDarkMode={() => setDarkMode((d) => !d)}
    />
  );
}

export default function App() {
  if (MAINTENANCE_MODE) {
    return <MaintenanceShell />;
  }
  return <WorkspaceApp />;
}

function WorkspaceApp() {
  const [lang, setLang] = useState<AppLanguage>('hi');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<'workspace' | 'results' | 'templates'>('workspace');

  const [title, setTitle] = useState<string>(STARTER_TEMPLATES[0].title);
  const [content, setContent] = useState<string>(STARTER_TEMPLATES[0].content);
  const [sourceConfig, setSourceConfig] = useState<SourceMatchConfig>(DEFAULT_SOURCE);
  const [extraRules, setExtraRules] = useState<ExtraReplaceRule[]>([]);
  const [emojiConfig, setEmojiConfig] = useState<EmojiConfig>(DEFAULT_EMOJI);
  const [formatConfig, setFormatConfig] = useState<FormatConfig>(DEFAULT_FORMAT);
  const [pdfConfig, setPdfConfig] = useState<PdfConfig>(DEFAULT_PDF);
  const [faqConfig, setFaqConfig] = useState<FaqConfig>(DEFAULT_FAQ);
  const [airlines, setAirlines] = useState<AirlineEntry[]>(() =>
    INITIAL_AIRLINES.map((a) => ({ ...a, selected: true }))
  );

  const [savedPresets, setSavedPresets] = useState<SavedWorkspacePreset[]>([]);
  const [results, setResults] = useState<GeneratedVersion[]>([]);
  const [validationError, setValidationError] = useState<string>('');
  const [titleError, setTitleError] = useState<string>('');
  const [toast, setToast] = useState<string>('');
  const [showLivePreview, setShowLivePreview] = useState<boolean>(true);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Load saved state on mount
  useEffect(() => {
    try {
      const prefsRaw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (prefsRaw) {
        const prefs = JSON.parse(prefsRaw);
        if (prefs.lang === 'en' || prefs.lang === 'hi') setLang(prefs.lang);
        if (typeof prefs.darkMode === 'boolean') setDarkMode(prefs.darkMode);
      }

      const presetsRaw = localStorage.getItem(PRESETS_STORAGE_KEY);
      if (presetsRaw) {
        const parsedPresets = JSON.parse(presetsRaw);
        if (Array.isArray(parsedPresets)) setSavedPresets(parsedPresets);
      }

      const draftRaw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (draftRaw) {
        const draft = JSON.parse(draftRaw);
        if (typeof draft.title === 'string') setTitle(draft.title);
        if (typeof draft.content === 'string') setContent(draft.content);
        if (draft.sourceConfig) setSourceConfig(draft.sourceConfig);
        if (Array.isArray(draft.extraRules)) setExtraRules(draft.extraRules);
        if (draft.emojiConfig) setEmojiConfig({ ...DEFAULT_EMOJI, ...draft.emojiConfig });
        if (draft.formatConfig) setFormatConfig({ ...DEFAULT_FORMAT, ...draft.formatConfig });
        if (draft.pdfConfig) setPdfConfig({ ...DEFAULT_PDF, ...draft.pdfConfig });
        if (draft.faqConfig) setFaqConfig({ ...DEFAULT_FAQ, ...draft.faqConfig });
        if (Array.isArray(draft.airlines)) setAirlines(draft.airlines);
      }
    } catch {
      // Ignore corrupted localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Persist prefs
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ lang, darkMode }));
    } catch {
      // Ignore quota errors
    }
  }, [lang, darkMode, hydrated]);

  // Auto-save workspace draft
  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            title,
            content,
            sourceConfig,
            extraRules,
            emojiConfig,
            formatConfig,
            pdfConfig,
            faqConfig,
            airlines,
          })
        );
      } catch {
        // Ignore quota errors
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [
    title,
    content,
    sourceConfig,
    extraRules,
    emojiConfig,
    formatConfig,
    pdfConfig,
    faqConfig,
    airlines,
    hydrated,
  ]);

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 2400);
  };

  const copy = UI_COPY[lang];

  const combinedSourceContent = useMemo(
    () => combineContentWithFaq(content, faqConfig),
    [content, faqConfig]
  );

  const liveMatchCount = useMemo(
    () => countSourceMatches(combinedSourceContent, title, sourceConfig, extraRules),
    [combinedSourceContent, title, sourceConfig, extraRules]
  );

  const selectedAirlines = useMemo(
    () => airlines.filter((a) => a.selected),
    [airlines]
  );

  const livePreviewVersion = useMemo(() => {
    if (!combinedSourceContent.trim() || selectedAirlines.length === 0) return null;
    return generateVersionForAirline(
      selectedAirlines[0],
      title,
      combinedSourceContent,
      sourceConfig,
      extraRules,
      emojiConfig,
      formatConfig
    );
  }, [combinedSourceContent, title, selectedAirlines, sourceConfig, extraRules, emojiConfig, formatConfig]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (val.trim()) {
      setTitleError('');
      setValidationError('');
    }
  };

  const handleGenerate = () => {
    if (!title.trim()) {
      const msg =
        lang === 'hi'
          ? 'Document / PDF Title zaroori hai — pehle Step 1 me title likho.'
          : 'Document / PDF Title is required — please enter a title in Step 1.';
      setTitleError(msg);
      setValidationError(msg);
      setActiveView('workspace');
      requestAnimationFrame(() => {
        titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        titleInputRef.current?.focus();
      });
      return;
    }
    if (!combinedSourceContent.trim()) {
      setValidationError(
        lang === 'hi'
          ? 'Pehle Step 1 mein original content paste karo.'
          : 'Please paste or write source content in Step 1 first.'
      );
      setActiveView('workspace');
      return;
    }
    const hasTokens = /\{\{(airline|short|iata|code|domain|region)\}\}/i.test(
      `${title}\n${combinedSourceContent}`
    );
    if (!sourceConfig.primaryName.trim() && !hasTokens && extraRules.length === 0) {
      setValidationError(
        lang === 'hi'
          ? 'Source airline naam likho ya {{airline}} token use karo.'
          : 'Enter a source airline/OTA name or use {{airline}} tokens.'
      );
      setActiveView('workspace');
      return;
    }
    if (selectedAirlines.length === 0) {
      setValidationError(
        lang === 'hi'
          ? 'Kam se kam ek target airline ya OTA select karo.'
          : 'Select at least one target airline or OTA in Step 2.'
      );
      setActiveView('workspace');
      return;
    }

    setTitleError('');
    setValidationError('');
    const generated = selectedAirlines.map((airline) =>
      generateVersionForAirline(
        airline,
        title,
        combinedSourceContent,
        sourceConfig,
        extraRules,
        emojiConfig,
        formatConfig
      )
    );
    setResults(generated);
    setActiveView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify(
      lang === 'hi'
        ? `${generated.length} versions generate ho gaye`
        : `Generated ${generated.length} versions`
    );
  };

  const handleUpdateVersion = (id: string, newTitle: string, newMarkdown: string) => {
    setResults((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        const plainBody = stripMarkdownToPlain(newMarkdown);
        const plainTitle = stripMarkdownToPlain(newTitle).trim();
        const fullPlainText = plainTitle ? `${plainTitle}\n\n${plainBody}` : plainBody;
        return {
          ...v,
          title: newTitle,
          markdownText: newMarkdown,
          plainText: plainBody,
          fullPlainText,
          htmlContent: markdownToHtml(newMarkdown, plainTitle),
          charCount: plainBody.length,
          wordCount: plainBody.trim() ? plainBody.trim().split(/\s+/).length : 0,
        };
      })
    );
  };

  const handleLoadStarterTemplate = (tpl: StarterContentTemplate) => {
    setTitle(tpl.title);
    setTitleError('');
    setValidationError('');
    setContent(tpl.content);
    setSourceConfig((prev) => ({
      ...prev,
      primaryName: tpl.sourceName,
      shortName: tpl.shortName,
      iataCode: tpl.iataCode,
      domain: tpl.domain,
    }));
    setActiveView('workspace');
    notify(lang === 'hi' ? `Template "${tpl.label}" load ho gaya` : `Loaded "${tpl.label}"`);
  };

  const handleSaveCurrentPreset = (name: string) => {
    const newPreset: SavedWorkspacePreset = {
      id: `preset-${Date.now()}`,
      name,
      updatedAt: new Date().toISOString(),
      title,
      content,
      sourceConfig,
      extraRules,
      emojiConfig,
      formatConfig,
      pdfConfig,
      faqConfig,
    };
    const next = [newPreset, ...savedPresets];
    setSavedPresets(next);
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(next));
      notify(lang === 'hi' ? `Preset "${name}" save ho gaya` : `Saved preset "${name}"`);
    } catch {
      notify(
        lang === 'hi'
          ? 'Storage full hai — chhoti image use karo ya purane presets hatao'
          : 'Browser storage full — remove old presets or use a smaller image'
      );
    }
  };

  const handleLoadSavedPreset = (preset: SavedWorkspacePreset) => {
    setTitle(preset.title);
    setTitleError('');
    setValidationError('');
    setContent(preset.content);
    setSourceConfig(preset.sourceConfig);
    setExtraRules(preset.extraRules);
    setEmojiConfig({ ...DEFAULT_EMOJI, ...preset.emojiConfig });
    setFormatConfig({ ...DEFAULT_FORMAT, ...preset.formatConfig });
    setPdfConfig({ ...DEFAULT_PDF, ...preset.pdfConfig });
    setFaqConfig(preset.faqConfig ? { ...DEFAULT_FAQ, ...preset.faqConfig } : DEFAULT_FAQ);
    setActiveView('workspace');
    notify(lang === 'hi' ? `Preset "${preset.name}" load ho gaya` : `Loaded "${preset.name}"`);
  };

  const handleDeleteSavedPreset = (id: string) => {
    const next = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(next);
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const handleResetWorkspace = () => {
    setTitle('');
    setContent('');
    setSourceConfig({
      primaryName: '',
      shortName: '',
      iataCode: '',
      domain: '',
      wholeWord: true,
      caseSensitive: false,
      preserveCase: true,
      enableSpintax: true,
    });
    setExtraRules([]);
    setTitleError('');
    setValidationError('');
    notify(lang === 'hi' ? 'Editor clear ho gaya' : 'Editor cleared');
  };

  const handleSelectView = (view: 'workspace' | 'results' | 'templates', scrollId?: string) => {
    setActiveView(view);
    if (scrollId) {
      requestAnimationFrame(() => {
        document.getElementById(scrollId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <Header
        brand={copy.brand}
        navLabels={{
          editor: copy.navEditor,
          directory: copy.navDirectory,
          templates: copy.navTemplates,
          results: `${copy.navResults}${results.length ? ` (${results.length})` : ''}`,
        }}
        primaryCta={copy.primaryCta}
        activeView={activeView}
        onSelectView={handleSelectView}
        onGenerate={handleGenerate}
      />

      {/* Workspace Intro & Mode Toolbar */}
      <div className="border-b border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="max-w-2xl">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
              Multi-Airline Content &amp; Batch PDF Studio
            </h1>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              {copy.heroSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented view tabs */}
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900">
              {(
                [
                  ['workspace', copy.navEditor],
                  ['templates', copy.navTemplates],
                  ['results', `${copy.navResults} (${results.length})`],
                ] as const
              ).map(([viewKey, label]) => (
                <button
                  key={viewKey}
                  type="button"
                  onClick={() => setActiveView(viewKey)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeView === viewKey
                      ? 'bg-white text-[#0B2545] shadow-xs dark:bg-slate-800 dark:text-amber-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Language Switcher */}
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'hi' ? 'en' : 'hi'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              title="Switch UI Language"
            >
              <Globe className="h-3.5 w-3.5 text-slate-500" />
              <span>{lang === 'hi' ? 'Hinglish' : 'English'}</span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle dark mode"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {activeView === 'workspace' && (
              <button
                type="button"
                onClick={handleResetWorkspace}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.clearDraft}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeView === 'workspace' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <EditorPanel
                  lang={lang}
                  title={title}
                  onTitleChange={handleTitleChange}
                  titleError={titleError}
                  titleInputRef={titleInputRef}
                  content={content}
                  onContentChange={setContent}
                  sourceConfig={sourceConfig}
                  onSourceConfigChange={setSourceConfig}
                  extraRules={extraRules}
                  onExtraRulesChange={setExtraRules}
                  formatConfig={formatConfig}
                  onFormatConfigChange={setFormatConfig}
                  emojiConfig={emojiConfig}
                  onEmojiConfigChange={setEmojiConfig}
                  faqConfig={faqConfig}
                  onFaqConfigChange={setFaqConfig}
                  liveMatchCount={liveMatchCount}
                  step1Title={copy.step1Title}
                  step1Hint={copy.step1Hint}
                  step3Title={copy.step3Title}
                  step3Hint={copy.step3Hint}
                />
              </div>

              <div className="lg:col-span-5">
                <DirectoryPanel
                  lang={lang}
                  airlines={airlines}
                  onAirlinesChange={setAirlines}
                  pdfConfig={pdfConfig}
                  onPdfConfigChange={setPdfConfig}
                  validationError={validationError}
                  onGenerate={handleGenerate}
                  step2Title={copy.step2Title}
                  step2Hint={copy.step2Hint}
                  step4Title={copy.step4Title}
                  step4Hint={copy.step4Hint}
                  loadAirlinesLabel={copy.loadAirlines}
                  loadOtasLabel={copy.loadOtas}
                  addSingleLabel={copy.addSingle}
                  addBulkLabel={copy.addBulk}
                  generateLabel={copy.generateBtn}
                />
              </div>
            </div>

            {/* Live Instant Preview for 1st Selected Target */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <Eye className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Live First-Target Preview
                      {livePreviewVersion ? ` — ${livePreviewVersion.airline.name}` : ''}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {livePreviewVersion
                        ? `${livePreviewVersion.replacementCount} replacements · ${livePreviewVersion.wordCount} words · ${livePreviewVersion.uniquenessPercent}% unique vs source`
                        : lang === 'hi'
                          ? 'Content aur target add karne par yahan turant live preview dikhega'
                          : 'Add source content and select at least one target to preview live replacements.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!content.trim() && (
                    <button
                      type="button"
                      onClick={() => handleLoadStarterTemplate(STARTER_TEMPLATES[0])}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-amber-400"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {lang === 'hi' ? 'Sample Guide Load Karo' : 'Load Sample Guide'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowLivePreview((p) => !p)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {showLivePreview ? 'Hide Preview' : 'Show Preview'}
                  </button>
                </div>
              </div>

              {showLivePreview && livePreviewVersion && (
                <div className="mt-4 space-y-3">
                  {(() => {
                    const renderPreviewImage = (pos: 'top-banner' | 'below-title' | 'bottom') => {
                      if (!pdfConfig.image?.dataUrl || pdfConfig.image.position !== pos) return null;
                      const caption = pdfConfig.image.caption
                        ?.trim()
                        .replace(/\{\{airline\}\}/gi, livePreviewVersion.airline.name)
                        .replace(/\{\{short\}\}/gi, livePreviewVersion.airline.shortName || livePreviewVersion.airline.name)
                        .replace(/\{\{iata\}\}/gi, livePreviewVersion.airline.iata || '')
                        .replace(/\{\{code\}\}/gi, livePreviewVersion.airline.iata || '')
                        .replace(/\{\{domain\}\}/gi, livePreviewVersion.airline.domain || '')
                        .replace(/\{\{region\}\}/gi, livePreviewVersion.airline.region || 'Global');
                      return (
                        <div
                          className={`flex flex-col ${
                            pdfConfig.image.align === 'center'
                              ? 'items-center'
                              : pdfConfig.image.align === 'right'
                                ? 'items-end'
                                : 'items-start'
                          }`}
                        >
                          <img
                            src={pdfConfig.image.dataUrl}
                            alt={pdfConfig.image.fileName}
                            style={{ width: `${pdfConfig.image.widthPercent}%` }}
                            className="max-h-40 rounded-lg border border-slate-200 object-contain dark:border-slate-800"
                          />
                          {caption && (
                            <p className="mt-1 text-xs italic text-slate-500 dark:text-slate-400">
                              {caption}
                            </p>
                          )}
                        </div>
                      );
                    };

                    return (
                      <>
                        {renderPreviewImage('top-banner')}

                        <div className="flex items-center gap-3">
                          {pdfConfig.image?.dataUrl && pdfConfig.image.position === 'header-logo' && (
                            <img
                              src={pdfConfig.image.dataUrl}
                              alt={pdfConfig.image.fileName}
                              className="h-9 w-auto max-w-[110px] shrink-0 rounded object-contain"
                            />
                          )}
                          {livePreviewVersion.title ? (
                            <p
                              className={`font-bold text-[#0B2545] dark:text-amber-300 ${
                                livePreviewVersion.fmt.font === 'times'
                                  ? 'font-serif'
                                  : livePreviewVersion.fmt.font === 'courier'
                                    ? 'font-mono'
                                    : 'font-sans'
                              }`}
                              style={{
                                fontSize: `${((livePreviewVersion.fmt.titleSize || 16) * 4) / 3}px`,
                              }}
                            >
                              {stripMarkdownToPlain(livePreviewVersion.title)}
                            </p>
                          ) : (
                            <p className="text-sm font-medium italic text-amber-700 dark:text-amber-400">
                              {lang === 'hi'
                                ? 'Title required hai — Step 1 me Document / PDF Title likho'
                                : 'Document / PDF Title is required — enter a title in Step 1'}
                            </p>
                          )}
                        </div>

                        {renderPreviewImage('below-title')}

                        <FormattedPreview
                          markdown={livePreviewVersion.markdownText}
                          fmt={livePreviewVersion.fmt}
                          highlightTerms={[
                            livePreviewVersion.airline.name,
                            livePreviewVersion.airline.shortName,
                            livePreviewVersion.airline.iata,
                            livePreviewVersion.airline.domain,
                          ]}
                          showHighlights={true}
                          maxHeightClass="max-h-64"
                        />

                        {renderPreviewImage('bottom')}
                      </>
                    );
                  })()}
                </div>
              )}
            </section>
          </div>
        )}

        {activeView === 'templates' && (
          <Suspense
            fallback={
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                Loading templates...
              </div>
            }
          >
            <TemplatesPanel
              lang={lang}
              savedPresets={savedPresets}
              onLoadStarter={handleLoadStarterTemplate}
              onSaveCurrentPreset={handleSaveCurrentPreset}
              onLoadSavedPreset={handleLoadSavedPreset}
              onDeleteSavedPreset={handleDeleteSavedPreset}
            />
          </Suspense>
        )}

        {activeView === 'results' && (
          <Suspense
            fallback={
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                Loading results...
              </div>
            }
          >
            <ResultsPanel
              lang={lang}
              versions={results}
              pdfConfig={pdfConfig}
              onUpdateVersion={handleUpdateVersion}
              onNotify={notify}
              onGoToSetup={() => setActiveView('workspace')}
              labels={copy}
            />
          </Suspense>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <p>Airlines Content Replacer Pro · Local-first batch content &amp; PDF workspace</p>
          <p>Drafts auto-saved in browser · Zero server uploads</p>
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#0B2545] px-4 py-2.5 text-sm font-medium text-white shadow-lg dark:bg-amber-400 dark:text-[#0B2545]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
