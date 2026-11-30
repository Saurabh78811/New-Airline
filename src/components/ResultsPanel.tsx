import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  Eye,
  FileArchive,
  FileDown,
  FileSpreadsheet,
  Search,
  Square,
} from 'lucide-react';
import { AppLanguage, GeneratedVersion, PdfConfig } from '../types';
import { FormattedPreview } from './FormattedPreview';
import { stripMarkdownToPlain } from '../utils/replacer';
import {
  downloadAllPdfsAsZip,
  downloadCombinedPdf,
  downloadCsvExport,
  downloadJsonExport,
  downloadMarkdownZip,
  downloadSinglePdf,
} from '../utils/pdfGenerator';

interface ResultsPanelProps {
  lang: AppLanguage;
  versions: GeneratedVersion[];
  pdfConfig: PdfConfig;
  onUpdateVersion: (id: string, newTitle: string, newMarkdown: string) => void;
  onNotify: (msg: string) => void;
  onGoToSetup: () => void;
  labels: {
    resultsTitle: string;
    resultsHint: string;
    copyAllPlain: string;
    copyAllRich: string;
    downloadCombinedPdf: string;
    downloadZipPdfs: string;
    exportCsv: string;
    exportJson: string;
    exportMdZip: string;
    noResultsTitle: string;
    noResultsDesc: string;
  };
}

export const ResultsPanel: React.FC<ResultsPanelProps> = ({
  lang,
  versions,
  pdfConfig,
  onUpdateVersion,
  onNotify,
  onGoToSetup,
  labels,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showHighlights, setShowHighlights] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [busyMode, setBusyMode] = useState<string>('');
  const [progressPct, setProgressPct] = useState<number>(0);

  useEffect(() => {
    const validIds = new Set(versions.map((v) => v.id));
    setSelectedIds((prev) => {
      const filtered = Array.from(prev).filter((id) => validIds.has(id));
      return filtered.length === prev.size ? prev : new Set(filtered);
    });
    if (editingId && !validIds.has(editingId)) {
      setEditingId(null);
    }
  }, [versions, editingId]);

  const filteredVersions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return versions;
    return versions.filter(
      (v) =>
        v.airline.name.toLowerCase().includes(q) ||
        v.airline.iata.toLowerCase().includes(q) ||
        v.airline.domain.toLowerCase().includes(q) ||
        v.plainText.toLowerCase().includes(q)
    );
  }, [versions, searchQuery]);

  // If user selected specific cards, export only those; otherwise export all filtered
  const exportTargets = useMemo(() => {
    if (selectedIds.size > 0) {
      return versions.filter((v) => selectedIds.has(v.id));
    }
    return filteredVersions;
  }, [versions, filteredVersions, selectedIds]);

  const toggleSelectCard = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    const allVisibleSelected =
      filteredVersions.length > 0 && filteredVersions.every((v) => selectedIds.has(v.id));
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredVersions.map((v) => v.id)));
    }
  };

  const copyPlain = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(message);
    } catch {
      onNotify(lang === 'hi' ? 'Clipboard permission denied' : 'Clipboard permission denied');
    }
  };

  const copyRichHtml = async (html: string, plain: string, message: string) => {
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' }),
        });
        await navigator.clipboard.write([item]);
        onNotify(message);
      } else {
        await navigator.clipboard.writeText(plain);
        onNotify(message);
      }
    } catch {
      await copyPlain(plain, message);
    }
  };

  const handleCopyAllPlain = () => {
    const joined = exportTargets
      .map((v) => `===== ${v.airline.name} (${v.airline.iata || v.airline.category}) =====\n${v.fullPlainText}`)
      .join('\n\n\n');
    copyPlain(
      joined,
      lang === 'hi' ? `${exportTargets.length} versions copy ho gaye` : `Copied ${exportTargets.length} versions`
    );
  };

  const handleCopyAllRich = () => {
    const html = exportTargets.map((v) => v.htmlContent).join('<hr/>');
    const plain = exportTargets.map((v) => v.fullPlainText).join('\n\n---\n\n');
    copyRichHtml(
      html,
      plain,
      lang === 'hi'
        ? `${exportTargets.length} rich versions copy ho gaye`
        : `Copied ${exportTargets.length} rich HTML versions`
    );
  };

  const handleCombinedPdf = async () => {
    setBusyMode('combined');
    setProgressPct(0);
    try {
      await downloadCombinedPdf(exportTargets, pdfConfig, setProgressPct);
      onNotify(lang === 'hi' ? 'Combined PDF download ho gayi' : 'Combined PDF downloaded');
    } catch (err) {
      console.error('Combined PDF error:', err);
      onNotify(lang === 'hi' ? 'PDF export fail hua, dobara try karo' : 'PDF export failed');
    } finally {
      setBusyMode('');
      setProgressPct(0);
    }
  };

  const handleZipPdfs = async () => {
    setBusyMode('zip');
    setProgressPct(0);
    try {
      await downloadAllPdfsAsZip(exportTargets, pdfConfig, setProgressPct);
      onNotify(
        lang === 'hi'
          ? `${exportTargets.length} PDFs ki ZIP file download ho gayi`
          : `Downloaded ZIP with ${exportTargets.length} PDFs`
      );
    } catch (err) {
      console.error('ZIP PDF error:', err);
      onNotify(lang === 'hi' ? 'ZIP export fail hua, dobara try karo' : 'ZIP export failed');
    } finally {
      setBusyMode('');
      setProgressPct(0);
    }
  };

  const handleCsvExport = () => {
    try {
      downloadCsvExport(exportTargets, pdfConfig.fileName);
    } catch (err) {
      console.error('CSV export error:', err);
      onNotify(lang === 'hi' ? 'CSV export fail hua' : 'CSV export failed');
    }
  };

  const handleJsonExport = () => {
    try {
      downloadJsonExport(exportTargets, pdfConfig.fileName);
    } catch (err) {
      console.error('JSON export error:', err);
      onNotify(lang === 'hi' ? 'JSON export fail hua' : 'JSON export failed');
    }
  };

  const handleMarkdownZipExport = async () => {
    try {
      await downloadMarkdownZip(exportTargets, pdfConfig.fileName);
    } catch (err) {
      console.error('Markdown ZIP export error:', err);
      onNotify(lang === 'hi' ? 'Markdown ZIP export fail hua' : 'Markdown ZIP export failed');
    }
  };

  const handleSinglePdfDownload = (v: GeneratedVersion, idx: number) => {
    try {
      downloadSinglePdf(v, idx, pdfConfig);
      onNotify(
        lang === 'hi' ? `${v.airline.name} PDF download ho gayi` : `Downloaded ${v.airline.name} PDF`
      );
    } catch (err) {
      console.error('Single PDF error:', err);
      onNotify(lang === 'hi' ? 'PDF download fail hua' : 'PDF download failed');
    }
  };

  const startEditing = (v: GeneratedVersion) => {
    setEditingId(v.id);
    setEditTitle(v.title);
    setEditBody(v.markdownText);
  };

  const saveEdit = (id: string) => {
    if (!editTitle.trim()) {
      onNotify(lang === 'hi' ? 'Title khali nahi ho sakta' : 'Title cannot be empty');
      return;
    }
    onUpdateVersion(id, editTitle, editBody);
    setEditingId(null);
    onNotify(lang === 'hi' ? 'Version update ho gaya' : 'Version updated');
  };

  if (versions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-950">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          {labels.noResultsTitle}
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
          {labels.noResultsDesc}
        </p>
        <button
          type="button"
          onClick={onGoToSetup}
          className="mt-5 cursor-pointer rounded-lg bg-[#0B2545] px-4 py-2 text-sm font-semibold text-white hover:bg-[#133868] dark:bg-amber-400 dark:text-[#0B2545]"
        >
          {lang === 'hi' ? 'Editor par jaao' : 'Go to Editor'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Summary & Export Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-[#0B2545] p-5 text-white dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-3xl font-bold text-amber-400 tabular-nums">
                {versions.length}
              </span>
              <span className="text-sm font-medium text-slate-200">
                {labels.resultsTitle}
                {selectedIds.size > 0 && (
                  <span className="ml-2 font-mono text-amber-300">
                    ({selectedIds.size} selected)
                  </span>
                )}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">{labels.resultsHint}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyAllPlain}
              disabled={!exportTargets.length}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {labels.copyAllPlain}
            </button>

            <button
              type="button"
              onClick={handleCopyAllRich}
              disabled={!exportTargets.length}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {labels.copyAllRich}
            </button>

            <button
              type="button"
              onClick={handleCombinedPdf}
              disabled={!exportTargets.length || !!busyMode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5" />
              {busyMode === 'combined' ? `${progressPct}%…` : labels.downloadCombinedPdf}
            </button>

            <button
              type="button"
              onClick={handleZipPdfs}
              disabled={!exportTargets.length || !!busyMode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileArchive className="h-3.5 w-3.5" />
              {busyMode === 'zip' ? `ZIP ${progressPct}%…` : labels.downloadZipPdfs}
            </button>
          </div>
        </div>

        {/* Secondary filter + data export bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'hi' ? 'Results filter karo...' : 'Filter results...'}
                className="w-48 rounded-lg border border-white/15 bg-white/10 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none sm:w-60"
              />
            </div>

            <button
              type="button"
              onClick={toggleSelectAllVisible}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              {filteredVersions.length > 0 && filteredVersions.every((v) => selectedIds.has(v.id)) ? (
                <CheckSquare className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Square className="h-3.5 w-3.5" />
              )}
              <span>{lang === 'hi' ? 'Select all' : 'Select visible'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHighlights((h) => !h)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
                showHighlights
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                  : 'border-white/15 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'Highlight Replacements' : 'Highlight Diff'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="mr-1 text-slate-400">Export:</span>
            <button
              type="button"
              onClick={handleCsvExport}
              className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <FileSpreadsheet className="h-3 w-3" />
              {labels.exportCsv}
            </button>
            <button
              type="button"
              onClick={handleJsonExport}
              className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <Download className="h-3 w-3" />
              {labels.exportJson}
            </button>
            <button
              type="button"
              onClick={handleMarkdownZipExport}
              className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <FileArchive className="h-3 w-3" />
              {labels.exportMdZip}
            </button>
          </div>
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-4">
        {filteredVersions.map((v, idx) => {
          const isEditing = editingId === v.id;
          const isChecked = selectedIds.has(v.id);
          const highlightTerms = [v.airline.name, v.airline.shortName, v.airline.iata, v.airline.domain];

          return (
            <article
              key={v.id}
              className={`rounded-xl border bg-white p-5 transition-colors dark:bg-slate-950 ${
                isChecked
                  ? 'border-amber-400 dark:border-amber-400'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleSelectCard(v.id)}
                    aria-label={`Select ${v.airline.name}`}
                    className="mt-1 text-slate-400 hover:text-[#0B2545] cursor-pointer dark:hover:text-amber-400"
                  >
                    {isChecked ? (
                      <CheckSquare className="h-4 w-4 text-[#0B2545] dark:text-amber-400" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {v.airline.name}
                      </h3>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{v.airline.iata || v.airline.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{v.airline.domain || 'No domain'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{v.replacementCount} replaced</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{v.wordCount} words</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{v.charCount} chars</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {v.uniquenessPercent}% unique
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => startEditing(v)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => saveEdit(v.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      copyPlain(
                        v.fullPlainText,
                        `${v.airline.name} ${lang === 'hi' ? 'copy ho gaya' : 'copied'}`
                      )
                    }
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Copy Text
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      copyRichHtml(
                        v.htmlContent,
                        v.fullPlainText,
                        `${v.airline.name} Rich HTML ${lang === 'hi' ? 'copy ho gaya' : 'copied'}`
                      )
                    }
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Rich Copy
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSinglePdfDownload(v, idx)}
                    className="rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#133868] cursor-pointer dark:bg-amber-400 dark:text-[#0B2545]"
                  >
                    PDF
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="mt-4 space-y-3">
                  <div>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Document title *"
                      className={`w-full rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-slate-900 dark:bg-slate-900 dark:text-white ${
                        !editTitle.trim()
                          ? 'border-red-500 focus:outline-none'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    />
                    {!editTitle.trim() && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {lang === 'hi' ? 'Title required hai.' : 'Title is required.'}
                      </p>
                    )}
                  </div>
                  <textarea
                    value={editBody}
                    onChange={(e) => setEditBody(e.target.value)}
                    rows={8}
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 cursor-pointer dark:border-slate-700 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!editTitle.trim()}
                      onClick={() => saveEdit(v.id)}
                      className="rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer dark:bg-amber-400 dark:text-[#0B2545]"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3.5 space-y-2.5">
                  {(() => {
                    const renderCardImage = (pos: 'top-banner' | 'below-title' | 'bottom') => {
                      if (!pdfConfig.image?.dataUrl || pdfConfig.image.position !== pos) return null;
                      const caption = pdfConfig.image.caption
                        ?.trim()
                        .replace(/\{\{airline\}\}/gi, v.airline.name)
                        .replace(/\{\{short\}\}/gi, v.airline.shortName || v.airline.name)
                        .replace(/\{\{iata\}\}/gi, v.airline.iata || '')
                        .replace(/\{\{code\}\}/gi, v.airline.iata || '')
                        .replace(/\{\{domain\}\}/gi, v.airline.domain || '')
                        .replace(/\{\{region\}\}/gi, v.airline.region || 'Global');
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
                            className="max-h-36 rounded-lg border border-slate-200 object-contain dark:border-slate-800"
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
                        {renderCardImage('top-banner')}

                        <div className="flex items-center gap-3">
                          {pdfConfig.image?.dataUrl && pdfConfig.image.position === 'header-logo' && (
                            <img
                              src={pdfConfig.image.dataUrl}
                              alt={pdfConfig.image.fileName}
                              className="h-8 w-auto max-w-[96px] shrink-0 rounded object-contain"
                            />
                          )}
                          {v.title && (
                            <p
                              className={`font-bold text-[#0B2545] dark:text-amber-300 ${
                                v.fmt.font === 'times'
                                  ? 'font-serif'
                                  : v.fmt.font === 'courier'
                                    ? 'font-mono'
                                    : 'font-sans'
                              }`}
                              style={{ fontSize: `${((v.fmt.titleSize || 16) * 4) / 3}px` }}
                            >
                              {stripMarkdownToPlain(v.title)}
                            </p>
                          )}
                        </div>

                        {renderCardImage('below-title')}

                        <FormattedPreview
                          markdown={v.markdownText}
                          fmt={v.fmt}
                          highlightTerms={highlightTerms}
                          showHighlights={showHighlights}
                        />

                        {renderCardImage('bottom')}
                      </>
                    );
                  })()}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
