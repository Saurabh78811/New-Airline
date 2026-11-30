import React, { useMemo, useRef, useState } from 'react';
import { CheckSquare, ImagePlus, ListPlus, Plus, Search, Square, Trash2, Upload, X } from 'lucide-react';
import {
  AirlineEntry,
  AppLanguage,
  PaperSize,
  PdfConfig,
  PdfImagePosition,
  PdfImageWidth,
  PdfLineSpacing,
  PdfMarginPreset,
  PdfOrientation,
  PdfTemplate,
} from '../types';

interface DirectoryPanelProps {
  lang: AppLanguage;
  airlines: AirlineEntry[];
  onAirlinesChange: (list: AirlineEntry[]) => void;
  pdfConfig: PdfConfig;
  onPdfConfigChange: (cfg: PdfConfig) => void;
  validationError: string;
  onGenerate: () => void;
  step2Title: string;
  step2Hint: string;
  step4Title: string;
  step4Hint: string;
  loadAirlinesLabel: string;
  loadOtasLabel: string;
  addSingleLabel: string;
  addBulkLabel: string;
  generateLabel: string;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#0B2545] focus:outline-none focus:ring-2 focus:ring-[#0B2545]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-amber-400';

const ACCENT_SWATCHES = [
  ['#0B2545', 'Navy'],
  ['#1E3A8A', 'Royal Blue'],
  ['#0F766E', 'Teal'],
  ['#991B1B', 'Crimson'],
  ['#334155', 'Slate'],
];

export const DirectoryPanel: React.FC<DirectoryPanelProps> = ({
  lang,
  airlines,
  onAirlinesChange,
  pdfConfig,
  onPdfConfigChange,
  validationError,
  onGenerate,
  step2Title,
  step2Hint,
  step4Title,
  step4Hint,
  loadAirlinesLabel,
  loadOtasLabel,
  addSingleLabel,
  addBulkLabel,
  generateLabel,
}) => {
  const [singleName, setSingleName] = useState('');
  const [singleShort, setSingleShort] = useState('');
  const [singleIata, setSingleIata] = useState('');
  const [singleDomain, setSingleDomain] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [addMode, setAddMode] = useState<'single' | 'bulk'>('single');
  const [bulkCategory, setBulkCategory] = useState<'Airline' | 'OTA' | 'Custom'>('Airline');
  const [bulkFeedback, setBulkFeedback] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bulkFileInputRef = useRef<HTMLInputElement | null>(null);

  const [imageError, setImageError] = useState('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setImageError(
        lang === 'hi'
          ? 'Image 15 MB se chhoti honi chahiye.'
          : 'Please choose an image smaller than 15 MB.'
      );
      return;
    }
    setImageError('');
    const reader = new FileReader();
    reader.onerror = () => {
      setImageError(lang === 'hi' ? 'Image read nahi ho paayi.' : 'Failed to read image file.');
    };
    reader.onload = () => {
      const src = String(reader.result || '');
      if (!src) return;
      const img = new Image();
      img.onerror = () => {
        setImageError(
          lang === 'hi' ? 'Valid PNG, JPG ya WebP image chuno.' : 'Please upload a valid PNG, JPG, or WebP image.'
        );
      };
      img.onload = () => {
        const maxDim = 1000;
        let w = img.naturalWidth || 800;
        let h = img.naturalHeight || 450;
        if (w > maxDim) {
          h = Math.max(1, Math.round((h * maxDim) / w));
          w = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
        }
        const isPngLike =
          file.type === 'image/png' ||
          file.type === 'image/svg+xml' ||
          file.type === 'image/webp';
        const dataUrl = isPngLike
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.85);
        onPdfConfigChange({
          ...pdfConfig,
          image: {
            dataUrl,
            fileName: file.name,
            aspectRatio: w / Math.max(1, h),
            position: pdfConfig.image?.position || 'below-title',
            align: pdfConfig.image?.align || 'center',
            widthPercent: pdfConfig.image?.widthPercent || 50,
            caption: pdfConfig.image?.caption || '',
          },
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const appendUniqueEntries = (incoming: AirlineEntry[]) => {
    const existing = new Set(airlines.map((a) => a.name.toLowerCase()));
    const merged = [...airlines];
    for (const item of incoming) {
      const cleanName = item.name.trim();
      if (cleanName && !existing.has(cleanName.toLowerCase())) {
        existing.add(cleanName.toLowerCase());
        merged.push({ ...item, name: cleanName });
      }
    }
    onAirlinesChange(merged);
  };

  const handleLoadPresets = async (kind: 'airlines' | 'otas') => {
    const mod = await import('../data/catalog');
    const presetList = kind === 'airlines' ? mod.POPULAR_AIRLINES : mod.POPULAR_OTAS;
    appendUniqueEntries(presetList.map((p) => ({ ...p, selected: true })));
  };

  const handleAddSingle = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = singleName.trim();
    if (!clean) return;
    const existingIdx = airlines.findIndex(
      (a) => a.name.toLowerCase() === clean.toLowerCase()
    );
    if (existingIdx !== -1) {
      onAirlinesChange(
        airlines.map((a, i) => (i === existingIdx ? { ...a, selected: true } : a))
      );
      setSingleName('');
      setSingleShort('');
      setSingleIata('');
      setSingleDomain('');
      return;
    }
    const guessedShort = singleShort.trim() || clean.split(/\s+/)[0];
    const guessedDomain =
      singleDomain.trim() || `${clean.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
    appendUniqueEntries([
      {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        shortName: guessedShort,
        iata: singleIata.trim().toUpperCase(),
        domain: guessedDomain,
        category: 'Custom',
        selected: true,
      },
    ]);
    setSingleName('');
    setSingleShort('');
    setSingleIata('');
    setSingleDomain('');
  };

  const parsedBulkPreview = useMemo(() => {
    if (!bulkInput.trim()) return { entries: [] as AirlineEntry[], duplicateCount: 0 };
    const existingNames = new Set(airlines.map((a) => a.name.trim().toLowerCase()));
    const seenInPaste = new Set<string>();
    const entries: AirlineEntry[] = [];
    let duplicateCount = 0;

    const extractEntry = (
      rawName: string,
      rawShort?: string,
      rawIata?: string,
      rawDomain?: string,
      idx = 0
    ) => {
      let cleanName = rawName.trim();
      let cleanIata = (rawIata || '').trim().toUpperCase();
      if (!cleanName) return;

      // Skip obvious CSV header lines
      if (/^(airline|name)$/i.test(cleanName) && /^(iata|code|short|shortname)$/i.test((rawShort || '').trim())) {
        return;
      }

      // Support "Emirates (EK)" shorthand when IATA not explicitly provided
      if (!cleanIata) {
        const parenMatch = cleanName.match(/^(.+?)\s*\(([A-Za-z0-9]{2,3})\)\s*$/);
        if (parenMatch) {
          cleanName = parenMatch[1].trim();
          cleanIata = parenMatch[2].toUpperCase();
        }
      }

      const key = cleanName.toLowerCase();
      if (existingNames.has(key) || seenInPaste.has(key)) {
        duplicateCount++;
        return;
      }
      seenInPaste.add(key);

      const shortName = (rawShort || '').trim() || cleanName.split(/\s+/)[0];
      const domain =
        (rawDomain || '').trim() || `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;

      entries.push({
        id: `bulk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        name: cleanName,
        shortName,
        iata: cleanIata,
        domain,
        category: bulkCategory,
        selected: true,
      });
    };

    const rawLines = bulkInput.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let idx = 0;
    for (const line of rawLines) {
      if (line.includes('|')) {
        const parts = line.split('|').map((p) => p.trim());
        extractEntry(parts[0] || '', parts[1], parts[2], parts[3], idx++);
      } else if (line.includes('\t')) {
        const parts = line.split('\t').map((p) => p.trim());
        extractEntry(parts[0] || '', parts[1], parts[2], parts[3], idx++);
      } else if (line.includes(',')) {
        const parts = line.split(',').map((p) => p.trim()).filter(Boolean);
        const looksLikeStructuredRow =
          parts.length >= 2 &&
          parts.length <= 4 &&
          ((parts[2] && /^[A-Za-z0-9]{2,3}$/.test(parts[2])) ||
            (parts[3] && /\.[a-z]{2,}$/i.test(parts[3])) ||
            (parts.length === 2 && /^[A-Za-z0-9]{2,3}$/.test(parts[1])));
        if (looksLikeStructuredRow) {
          if (parts.length === 2 && /^[A-Za-z0-9]{2,3}$/.test(parts[1])) {
            extractEntry(parts[0], '', parts[1], '', idx++);
          } else {
            extractEntry(parts[0] || '', parts[1], parts[2], parts[3], idx++);
          }
        } else {
          for (const item of parts) {
            extractEntry(item, '', '', '', idx++);
          }
        }
      } else {
        extractEntry(line, '', '', '', idx++);
      }
    }

    return { entries, duplicateCount };
  }, [bulkInput, airlines, bulkCategory]);

  const handleAddBulk = () => {
    if (!parsedBulkPreview.entries.length) return;
    const addedCount = parsedBulkPreview.entries.length;
    appendUniqueEntries(parsedBulkPreview.entries);
    setBulkInput('');
    setBulkFeedback(
      lang === 'hi'
        ? `${addedCount} airlines list me add ho gayi!`
        : `Added ${addedCount} targets to your list!`
    );
    setTimeout(() => setBulkFeedback(''), 3000);
  };

  const handleBulkFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      if (text.trim()) {
        setBulkInput((prev) => (prev.trim() ? `${prev.trim()}\n${text.trim()}` : text.trim()));
      }
    };
    reader.readAsText(file);
  };

  const toggleSelect = (id: string) => {
    onAirlinesChange(
      airlines.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a))
    );
  };

  const removeEntry = (id: string) => {
    onAirlinesChange(airlines.filter((a) => a.id !== id));
  };

  const selectedCount = useMemo(
    () => airlines.filter((a) => a.selected).length,
    [airlines]
  );

  const filteredAirlines = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return airlines;
    return airlines.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.shortName.toLowerCase().includes(q) ||
        a.iata.toLowerCase().includes(q) ||
        a.domain.toLowerCase().includes(q)
    );
  }, [airlines, filterQuery]);

  const allFilteredSelected = useMemo(
    () => filteredAirlines.length > 0 && filteredAirlines.every((a) => a.selected),
    [filteredAirlines]
  );

  const selectAllFiltered = (state: boolean) => {
    const visibleIds = new Set(filteredAirlines.map((a) => a.id));
    onAirlinesChange(
      airlines.map((a) => (visibleIds.has(a.id) ? { ...a, selected: state } : a))
    );
  };

  return (
    <div id="directory-section" className="space-y-6">
      {/* Step 2: Airlines / OTA Directory */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              02. {step2Title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{step2Hint}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleLoadPresets('airlines')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {loadAirlinesLabel}
            </button>
            <button
              type="button"
              onClick={() => void handleLoadPresets('otas')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {loadOtasLabel}
            </button>
          </div>
        </div>

        {/* Single vs Bulk Add Mode Switcher */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setAddMode('single')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                addMode === 'single'
                  ? 'bg-white text-[#0B2545] shadow-2xs dark:bg-slate-800 dark:text-amber-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'Single Add' : 'Single Add'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAddMode('bulk')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                addMode === 'bulk'
                  ? 'bg-white text-[#0B2545] shadow-2xs dark:bg-slate-800 dark:text-amber-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <ListPlus className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'Bulk Add Airlines' : 'Bulk Add Airlines'}</span>
            </button>
          </div>

          {bulkFeedback && (
            <span role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {bulkFeedback}
            </span>
          )}
        </div>

        {/* Add single target */}
        {addMode === 'single' ? (
          <form onSubmit={handleAddSingle} className="mt-3 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                type="text"
                aria-label={lang === 'hi' ? 'Airline ya OTA naam' : 'Airline or OTA Name'}
                value={singleName}
                onChange={(e) => setSingleName(e.target.value)}
                placeholder={lang === 'hi' ? 'Airline ya OTA naam *' : 'Airline or OTA Name *'}
                className={`${inputCls} sm:col-span-6`}
              />
              <input
                type="text"
                aria-label="Short brand name"
                value={singleShort}
                onChange={(e) => setSingleShort(e.target.value)}
                placeholder={lang === 'hi' ? 'Short (opt.)' : 'Short (opt.)'}
                className={`${inputCls} sm:col-span-4`}
              />
              <input
                type="text"
                aria-label="IATA code"
                value={singleIata}
                onChange={(e) => setSingleIata(e.target.value)}
                placeholder="IATA"
                maxLength={4}
                className={`${inputCls} font-mono uppercase sm:col-span-2`}
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                aria-label="Target website domain"
                value={singleDomain}
                onChange={(e) => setSingleDomain(e.target.value)}
                placeholder={lang === 'hi' ? 'Domain optional (e.g. emirates.com)' : 'Domain optional (e.g. emirates.com)'}
                className={`${inputCls} font-mono text-xs sm:flex-1`}
              />
              <button
                type="submit"
                disabled={!singleName.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-[#0B2545] transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{addSingleLabel}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {lang === 'hi'
                  ? 'Ek saath multiple airlines paste karo (har line me ek, comma, ya Name | Short | IATA | Domain):'
                  : 'Paste multiple airlines (one per line, comma-separated, Name (IATA), or Name | Short | IATA | Domain):'}
              </p>

              <div className="flex items-center gap-1.5">
                <input
                  ref={bulkFileInputRef}
                  type="file"
                  accept=".txt,.csv,text/plain,text/csv"
                  aria-label="Upload CSV or TXT airline list"
                  onChange={handleBulkFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => bulkFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Upload className="h-3 w-3" />
                  <span>{lang === 'hi' ? 'CSV / TXT' : 'Import File'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBulkInput(
                      'Emirates | Emirates | EK | emirates.com\nQatar Airways | Qatar | QR | qatarairways.com\nIndiGo | IndiGo | 6E | goindigo.in\nAir India | Air India | AI | airindia.com\nSingapore Airlines | Singapore | SQ | singaporeair.com'
                    )
                  }
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-[#0B2545] hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400"
                >
                  {lang === 'hi' ? 'Example Bharein' : 'Fill Sample'}
                </button>
              </div>
            </div>

            <textarea
              aria-label="Bulk paste airlines or OTAs"
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              rows={5}
              placeholder={
                'Emirates | Emirates | EK | emirates.com\nQatar Airways (QR)\nIndiGo, Air India, SpiceJet'
              }
              className={`${inputCls} mt-2 resize-y font-mono text-xs`}
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="bulk-category-select"
                  className="text-[11px] font-medium text-slate-600 dark:text-slate-300"
                >
                  {lang === 'hi' ? 'Type:' : 'Category:'}
                </label>
                <select
                  id="bulk-category-select"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value as 'Airline' | 'OTA' | 'Custom')}
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="Airline">Airline</option>
                  <option value="OTA">OTA</option>
                  <option value="Custom">Custom</option>
                </select>

                {bulkInput.trim() && (
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                    {parsedBulkPreview.entries.length}{' '}
                    {lang === 'hi' ? 'nayee ready' : 'ready to add'}
                    {parsedBulkPreview.duplicateCount > 0
                      ? ` · ${parsedBulkPreview.duplicateCount} ${lang === 'hi' ? 'duplicate skip' : 'duplicates skipped'}`
                      : ''}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkInput('')}
                  disabled={!bulkInput}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleAddBulk}
                  disabled={!parsedBulkPreview.entries.length}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <ListPlus className="h-3.5 w-3.5" />
                  <span>
                    {parsedBulkPreview.entries.length > 0
                      ? `${addBulkLabel} (${parsedBulkPreview.entries.length})`
                      : addBulkLabel}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Added Directory Table/List */}
        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {selectedCount} / {airlines.length}
              </span>
              <span>{lang === 'hi' ? 'targets active hain' : 'targets selected'}</span>
            </div>

            {airlines.length > 0 && (
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => selectAllFiltered(!allFilteredSelected)}
                  className="font-medium text-slate-700 hover:text-[#0B2545] cursor-pointer dark:text-slate-300 dark:hover:text-amber-400"
                >
                  {!allFilteredSelected
                    ? lang === 'hi'
                      ? 'Sab select karo'
                      : 'Select all'
                    : lang === 'hi'
                      ? 'Sab unselect karo'
                      : 'Deselect all'}
                </button>
                <button
                  type="button"
                  onClick={() => onAirlinesChange([])}
                  className="font-medium text-red-600 hover:underline cursor-pointer dark:text-red-400"
                >
                  {lang === 'hi' ? 'Clear list' : 'Clear all'}
                </button>
              </div>
            )}
          </div>

          {airlines.length > 0 && (
            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                aria-label="Filter target airlines or OTAs"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={lang === 'hi' ? 'Airline, code ya domain search karo...' : 'Filter by name, IATA code, or domain...'}
                className={`${inputCls} pl-9 text-xs`}
              />
            </div>
          )}

          {airlines.length === 0 ? (
            <div className="mt-3 rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {lang === 'hi'
                ? 'Abhi koi airline ya OTA add nahi hai. Upar se 50 Airlines ya 20 OTAs load karo!'
                : 'No targets added yet. Load 50 popular airlines or add custom entries above.'}
            </div>
          ) : (
            <div className="mt-3 max-h-64 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {filteredAirlines.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/70"
                >
                  <button
                    type="button"
                    onClick={() => toggleSelect(item.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                  >
                    {item.selected ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-[#0B2545] dark:text-amber-400" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {item.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{item.iata || '—'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.domain || 'no domain'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => removeEntry(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Step 4: Advanced PDF Styling & Optional Image */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              04. {step4Title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{step4Hint}</p>
          </div>

          {/* Mini live layout thumbnail */}
          <div
            className="flex h-14 w-11 shrink-0 flex-col justify-between overflow-hidden rounded border border-slate-300 p-1 shadow-2xs dark:border-slate-700"
            style={{ backgroundColor: pdfConfig.pageBgColor || '#FFFFFF' }}
            title="Live PDF page layout preview"
          >
            <div>
              {pdfConfig.template === 'executive' && (
                <div className="-mx-1 -mt-1 mb-1 h-2" style={{ backgroundColor: pdfConfig.accentColor }} />
              )}
              {pdfConfig.template === 'boarding' && (
                <div className="mb-1 h-2.5 rounded-xs border border-slate-300 bg-slate-100" style={{ borderLeft: `2px solid ${pdfConfig.accentColor}` }} />
              )}
              {pdfConfig.template === 'minimal' && (
                <div className="mb-1 h-0.5 w-3" style={{ backgroundColor: pdfConfig.accentColor }} />
              )}
              {pdfConfig.image?.dataUrl && (
                <div className="mb-1 h-2 w-full rounded-xs bg-amber-300/60" />
              )}
              <div className="h-1 w-7 rounded-full" style={{ backgroundColor: pdfConfig.accentColor }} />
              <div className="mt-1 space-y-0.5">
                <div className="h-0.5 w-full bg-slate-300" />
                <div className="h-0.5 w-5/6 bg-slate-300" />
                <div className="h-0.5 w-4/6 bg-slate-300" />
              </div>
            </div>
            {pdfConfig.includeFooter && (
              <div className="h-0.5 w-full border-t border-slate-200" />
            )}
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {/* File Name + Paper + Orientation */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label
                htmlFor="pdf-base-filename"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Base File Name (opt.)
              </label>
              <input
                id="pdf-base-filename"
                type="text"
                value={pdfConfig.fileName}
                onChange={(e) => onPdfConfigChange({ ...pdfConfig, fileName: e.target.value })}
                placeholder="e.g. flight-guide"
                className={`${inputCls} mt-1 text-xs`}
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                {lang === 'hi' ? 'Paper' : 'Paper'}
              </label>
              <div className="mt-1 grid grid-cols-2 gap-1">
                {(['a4', 'letter'] as PaperSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onPdfConfigChange({ ...pdfConfig, paperSize: sz })}
                    className={`rounded-md border px-2 py-2 text-xs font-semibold uppercase cursor-pointer ${
                      pdfConfig.paperSize === sz
                        ? 'border-[#0B2545] bg-[#0B2545] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2545]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                {lang === 'hi' ? 'Orientation' : 'Orientation'}
              </label>
              <div className="mt-1 grid grid-cols-2 gap-1">
                {(['portrait', 'landscape'] as PdfOrientation[]).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => onPdfConfigChange({ ...pdfConfig, orientation: ori })}
                    className={`rounded-md border px-2 py-2 text-xs font-medium capitalize cursor-pointer ${
                      (pdfConfig.orientation || 'portrait') === ori
                        ? 'border-[#0B2545] bg-[#0B2545] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2545]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {ori}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 5 Layout Templates */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {lang === 'hi' ? 'PDF Layout Template' : 'PDF Layout Template'}
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {(
                [
                  ['editorial', 'Clean Doc'],
                  ['executive', 'Executive'],
                  ['boarding', 'Aviation'],
                  ['minimal', 'Minimal'],
                  ['bordered', 'Framed'],
                ] as [PdfTemplate, string][]
              ).map(([tpl, label]) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => onPdfConfigChange({ ...pdfConfig, template: tpl })}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                    pdfConfig.template === tpl
                      ? 'border-[#0B2545] bg-[#0B2545] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2545]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Margins + Line Spacing */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                {lang === 'hi' ? 'Page Margins' : 'Page Margins'}
              </label>
              <div className="mt-1 grid grid-cols-3 gap-1">
                {(
                  [
                    ['narrow', 'Narrow'],
                    ['normal', 'Normal'],
                    ['wide', 'Wide'],
                  ] as [PdfMarginPreset, string][]
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onPdfConfigChange({ ...pdfConfig, marginPreset: m })}
                    className={`rounded-md border px-2 py-1.5 text-xs font-medium cursor-pointer ${
                      (pdfConfig.marginPreset || 'normal') === m
                        ? 'border-[#0B2545] bg-[#0B2545] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2545]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                {lang === 'hi' ? 'Line Spacing' : 'Line Spacing'}
              </label>
              <div className="mt-1 grid grid-cols-3 gap-1">
                {(
                  [
                    ['compact', 'Tight'],
                    ['normal', 'Normal'],
                    ['relaxed', 'Relaxed'],
                  ] as [PdfLineSpacing, string][]
                ).map(([sp, label]) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => onPdfConfigChange({ ...pdfConfig, lineSpacing: sp })}
                    className={`rounded-md border px-2 py-1.5 text-xs font-medium cursor-pointer ${
                      (pdfConfig.lineSpacing || 'normal') === sp
                        ? 'border-[#0B2545] bg-[#0B2545] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2545]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Colors: Heading Accent + Custom Picker + Body Color + Page Tint */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/50">
            <div>
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Heading &amp; Brand Color
              </span>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {ACCENT_SWATCHES.map(([hex, label]) => (
                  <button
                    key={hex}
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={() => onPdfConfigChange({ ...pdfConfig, accentColor: hex })}
                    className={`h-6 w-6 rounded-full border-2 transition-transform cursor-pointer ${
                      pdfConfig.accentColor === hex
                        ? 'scale-110 border-amber-400 ring-2 ring-amber-400/40'
                        : 'border-white dark:border-slate-800'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <label
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-mono text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  title="Pick custom hex color"
                >
                  <input
                    type="color"
                    aria-label="Pick custom accent color"
                    value={
                      /^#[0-9a-f]{6}$/i.test(pdfConfig.accentColor)
                        ? pdfConfig.accentColor
                        : '#0B2545'
                    }
                    onChange={(e) => onPdfConfigChange({ ...pdfConfig, accentColor: e.target.value })}
                    className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span>{pdfConfig.accentColor}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="pdf-body-ink"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Body Ink
                </label>
                <select
                  id="pdf-body-ink"
                  value={pdfConfig.bodyColor || '#1E293B'}
                  onChange={(e) => onPdfConfigChange({ ...pdfConfig, bodyColor: e.target.value })}
                  className={`${inputCls} mt-1 text-xs`}
                >
                  <option value="#1E293B">Slate Dark</option>
                  <option value="#0F172A">Deep Ink</option>
                  <option value="#334155">Charcoal</option>
                  <option value="#000000">Pure Black</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pdf-page-tint"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {lang === 'hi' ? 'Page Paper' : 'Page Tint'}
                </label>
                <select
                  id="pdf-page-tint"
                  value={pdfConfig.pageBgColor || '#FFFFFF'}
                  onChange={(e) => onPdfConfigChange({ ...pdfConfig, pageBgColor: e.target.value })}
                  className={`${inputCls} mt-1 text-xs`}
                >
                  <option value="#FFFFFF">Pure White</option>
                  <option value="#FFFDF7">Warm Ivory</option>
                  <option value="#F8FAFC">Cool Slate</option>
                </select>
              </div>
            </div>
          </div>

          {/* Optional Watermark & Custom Footer */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pdf-custom-footer"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Custom Footer Text (opt.)
              </label>
              <input
                id="pdf-custom-footer"
                type="text"
                value={pdfConfig.customFooterText || ''}
                onChange={(e) => onPdfConfigChange({ ...pdfConfig, customFooterText: e.target.value })}
                placeholder="Airlines Content Replacer Studio"
                className={`${inputCls} mt-1 text-xs`}
              />
            </div>
            <div>
              <label
                htmlFor="pdf-watermark-text"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                {lang === 'hi' ? 'Watermark Text (opt.)' : 'Diagonal Watermark (opt.)'}
              </label>
              <input
                id="pdf-watermark-text"
                type="text"
                value={pdfConfig.watermarkText || ''}
                onChange={(e) => onPdfConfigChange({ ...pdfConfig, watermarkText: e.target.value })}
                placeholder="e.g. DRAFT or {{iata}}"
                className={`${inputCls} mt-1 text-xs`}
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={pdfConfig.includeHeader}
                onChange={(e) => onPdfConfigChange({ ...pdfConfig, includeHeader: e.target.checked })}
                className="accent-[#0B2545]"
              />
              <span>Header</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={pdfConfig.includeFooter}
                onChange={(e) => onPdfConfigChange({ ...pdfConfig, includeFooter: e.target.checked })}
                className="accent-[#0B2545]"
              />
              <span>Page #</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={pdfConfig.includeToc}
                onChange={(e) => onPdfConfigChange({ ...pdfConfig, includeToc: e.target.checked })}
                className="accent-[#0B2545]"
              />
              <span>Index TOC</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={Boolean(pdfConfig.pageBorder)}
                onChange={(e) => onPdfConfigChange({ ...pdfConfig, pageBorder: e.target.checked })}
                className="accent-[#0B2545]"
              />
              <span>{lang === 'hi' ? 'Page Border' : 'Page Border'}</span>
            </label>
          </div>

          {/* Optional Image Attachment for PDF & Preview */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImagePlus className="h-4 w-4 text-[#0B2545] dark:text-amber-400" />
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {lang === 'hi' ? 'Optional Image / Logo / Banner' : 'Optional Image / Logo / Banner'}
                  </span>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {lang === 'hi'
                      ? 'Agar chaho toh PDF aur Preview me ek image add kar sakte ho'
                      : 'Optional graphic embedded into PDFs and preview cards'}
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                aria-label="Upload optional PDF image"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleImageUpload}
                className="hidden"
              />

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B2545] hover:border-amber-400 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-amber-400"
                >
                  {pdfConfig.image?.dataUrl
                    ? lang === 'hi'
                      ? 'Image Badlo'
                      : 'Change Image'
                    : lang === 'hi'
                      ? '+ Image Chuno'
                      : '+ Upload Image'}
                </button>
                {pdfConfig.image?.dataUrl && (
                  <button
                    type="button"
                    onClick={() => onPdfConfigChange({ ...pdfConfig, image: null })}
                    aria-label="Remove image"
                    className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {imageError && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                {imageError}
              </p>
            )}

            {pdfConfig.image?.dataUrl && (
              <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <img
                    src={pdfConfig.image.dataUrl}
                    alt={pdfConfig.image.fileName}
                    className="h-12 w-16 rounded border border-slate-200 bg-white object-contain p-0.5 dark:border-slate-700 dark:bg-slate-950"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                      {pdfConfig.image.fileName}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {lang === 'hi' ? 'Position, size aur caption niche set karo' : 'Configure placement, width, and caption below'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="pdf-image-placement"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                    >
                      Placement
                    </label>
                    <select
                      id="pdf-image-placement"
                      value={pdfConfig.image.position}
                      onChange={(e) =>
                        onPdfConfigChange({
                          ...pdfConfig,
                          image: { ...pdfConfig.image!, position: e.target.value as PdfImagePosition },
                        })
                      }
                      className={`${inputCls} mt-1 text-xs`}
                    >
                      <option value="top-banner">Top Banner</option>
                      <option value="below-title">Below Title</option>
                      <option value="bottom">Bottom of Page</option>
                      <option value="header-logo">Header Logo</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="pdf-image-width"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                    >
                      Width
                    </label>
                    <select
                      id="pdf-image-width"
                      value={pdfConfig.image.widthPercent}
                      onChange={(e) =>
                        onPdfConfigChange({
                          ...pdfConfig,
                          image: {
                            ...pdfConfig.image!,
                            widthPercent: Number(e.target.value) as PdfImageWidth,
                          },
                        })
                      }
                      className={`${inputCls} mt-1 text-xs font-mono`}
                    >
                      <option value={25}>25%</option>
                      <option value={50}>50%</option>
                      <option value={75}>75%</option>
                      <option value={100}>100%</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="pdf-image-align"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                    >
                      Align
                    </label>
                    <select
                      id="pdf-image-align"
                      value={pdfConfig.image.align}
                      onChange={(e) =>
                        onPdfConfigChange({
                          ...pdfConfig,
                          image: {
                            ...pdfConfig.image!,
                            align: e.target.value as 'left' | 'center' | 'right',
                          },
                        })
                      }
                      className={`${inputCls} mt-1 text-xs`}
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>

                <input
                  type="text"
                  aria-label="Optional image caption"
                  value={pdfConfig.image.caption}
                  onChange={(e) =>
                    onPdfConfigChange({
                      ...pdfConfig,
                      image: { ...pdfConfig.image!, caption: e.target.value },
                    })
                  }
                  placeholder={
                    lang === 'hi'
                      ? 'Optional caption (e.g. {{airline}} Support Visual)'
                      : 'Optional caption (supports {{airline}}, {{iata}})'
                  }
                  className={`${inputCls} text-xs`}
                />
              </div>
            )}
          </div>

          {validationError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {validationError}
            </p>
          )}

          <button
            type="button"
            onClick={onGenerate}
            className="w-full cursor-pointer rounded-lg bg-[#0B2545] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#133868] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:bg-amber-400 dark:text-[#0B2545] dark:hover:bg-amber-300"
          >
            {generateLabel} ({selectedCount})
          </button>
        </div>
      </section>
    </div>
  );
};
