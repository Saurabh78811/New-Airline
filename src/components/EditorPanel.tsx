import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  HelpCircle,
  Plus,
  RefreshCw,
  Smile,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  AppLanguage,
  EmojiConfig,
  EmojiScope,
  ExtraReplaceRule,
  FaqConfig,
  FaqFormatStyle,
  FormatConfig,
  PdfFont,
  SourceMatchConfig,
  TextAlign,
} from '../types';
import {
  detectEmojisInText,
  extractSourceHintFromText,
  formatFaqMarkdown,
} from '../utils/replacer';

interface EditorPanelProps {
  lang: AppLanguage;
  title: string;
  onTitleChange: (val: string) => void;
  titleError?: string;
  titleInputRef?: React.RefObject<HTMLInputElement | null>;
  content: string;
  onContentChange: (val: string) => void;
  sourceConfig: SourceMatchConfig;
  onSourceConfigChange: (cfg: SourceMatchConfig) => void;
  extraRules: ExtraReplaceRule[];
  onExtraRulesChange: (rules: ExtraReplaceRule[]) => void;
  formatConfig: FormatConfig;
  onFormatConfigChange: (cfg: FormatConfig) => void;
  emojiConfig: EmojiConfig;
  onEmojiConfigChange: (cfg: EmojiConfig) => void;
  faqConfig: FaqConfig;
  onFaqConfigChange: (cfg: FaqConfig) => void;
  liveMatchCount: number;
  step1Title: string;
  step1Hint: string;
  step3Title: string;
  step3Hint: string;
}

const FONT_OPTIONS: [PdfFont, string][] = [
  ['helvetica', 'Helvetica (Sans)'],
  ['times', 'Times (Serif)'],
  ['courier', 'Courier (Mono)'],
];

const SIZE_OPTIONS = [9, 10, 11, 12, 13, 14, 15, 16];

const ALIGN_OPTIONS: [TextAlign, string][] = [
  ['left', 'Left'],
  ['justify', 'Justify'],
  ['center', 'Center'],
  ['right', 'Right'],
];

const AVIATION_EMOJI_GROUPS: Array<{ label: string; emojis: string[] }> = [
  { label: 'Flights', emojis: ['✈️', '🛫', '🛬', '🎫', '🧳', '🛂', '🌍'] },
  { label: 'Support', emojis: ['📞', '☎️', '💬', '📧', '🕒', '🔗', '📱'] },
  { label: 'Status', emojis: ['✅', '✔️', '⚠️', '❌', '💡', '📌', '⭐'] },
  { label: 'Policy', emojis: ['💳', '💰', '🔄', '📋', '🛡️', '🔒', '🚀'] },
];

const ROTATION_PRESETS: Array<{ label: string; pool: string }> = [
  { label: 'Flights', pool: '✈️ 🛫 🛬 🎫 🌍' },
  { label: 'Support', pool: '📞 ☎️ 💬 📧 📱' },
  { label: 'Checkmarks', pool: '✅ ✔️ ⭐ 💡 📌' },
];

const baseInputCls =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none focus:ring-2 focus:ring-[#0B2545]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-400 dark:focus:ring-amber-400/20';

const inputCls = `w-full ${baseInputCls}`;

const toolBtnCls =
  'rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';

export const EditorPanel: React.FC<EditorPanelProps> = ({
  lang,
  title,
  onTitleChange,
  titleError,
  titleInputRef,
  content,
  onContentChange,
  sourceConfig,
  onSourceConfigChange,
  extraRules,
  onExtraRulesChange,
  formatConfig,
  onFormatConfigChange,
  emojiConfig,
  onEmojiConfigChange,
  faqConfig,
  onFaqConfigChange,
  liveMatchCount,
  step1Title,
  step1Hint,
  step3Title,
  step3Hint,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [activePairTargetId, setActivePairTargetId] = useState<string | null>(null);
  const [showEmojiPalette, setShowEmojiPalette] = useState<boolean>(false);
  const [showFaqPanel, setShowFaqPanel] = useState<boolean>(false);

  const detectedEmojis = useMemo(
    () => detectEmojisInText(`${title}\n${content}`),
    [title, content]
  );

  const totalDetectedEmojiCount = useMemo(
    () => detectedEmojis.reduce((sum, d) => sum + d.count, 0),
    [detectedEmojis]
  );

  const restoreSelection = (start: number, end: number) => {
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(start, end);
      }
    });
  };

  const applyLinePrefix = (prefix: string, stripPattern: RegExp) => {
    const el = textareaRef.current;
    if (!el) return;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const lineStart = content.lastIndexOf('\n', s - 1) + 1;
    let lineEnd = content.indexOf('\n', e);
    if (lineEnd === -1) lineEnd = content.length;

    const selectedLines = content.slice(lineStart, lineEnd).split('\n');
    const single = selectedLines.length === 1;
    const updated = selectedLines
      .map((line) => {
        if (!single && !line.trim()) return line;
        return prefix + line.replace(stripPattern, '');
      })
      .join('\n');

    onContentChange(content.slice(0, lineStart) + updated + content.slice(lineEnd));
    restoreSelection(s === e ? lineStart + updated.length : lineStart, lineStart + updated.length);
  };

  const applyWrap = (marker: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const selected = content.slice(s, e);
    const len = marker.length;
    if (selected.length >= len * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
      const inner = selected.slice(len, -len);
      onContentChange(content.slice(0, s) + inner + content.slice(e));
      restoreSelection(s, s + inner.length);
    } else {
      onContentChange(content.slice(0, s) + marker + selected + marker + content.slice(e));
      if (s === e) restoreSelection(s + len, s + len);
      else restoreSelection(s, e + len * 2);
    }
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onContentChange(content + snippet);
      return;
    }
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const selected = content.slice(s, e);
    const finalSnippet =
      snippet === '{opt1|opt2}' && selected.trim()
        ? `{${selected.trim()}|alternative}`
        : snippet;
    onContentChange(content.slice(0, s) + finalSnippet + content.slice(e));
    restoreSelection(s + finalSnippet.length, s + finalSnippet.length);
  };

  const handleAutoDetectSource = () => {
    const detected = extractSourceHintFromText(`${title}\n${content}`);
    if (detected) {
      onSourceConfigChange({
        ...sourceConfig,
        primaryName: detected.primaryName ?? sourceConfig.primaryName,
        shortName: detected.shortName ?? sourceConfig.shortName,
        iataCode: detected.iataCode ?? sourceConfig.iataCode,
        domain: detected.domain ?? sourceConfig.domain,
      });
    }
  };

  const addExtraRule = () => {
    onExtraRulesChange([
      ...extraRules,
      {
        id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        find: '',
        replace: '',
        wholeWord: true,
        caseSensitive: false,
      },
    ]);
  };

  const updateExtraRule = (id: string, patch: Partial<ExtraReplaceRule>) => {
    onExtraRulesChange(extraRules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeExtraRule = (id: string) => {
    onExtraRulesChange(extraRules.filter((r) => r.id !== id));
  };

  const addEmojiPair = () => {
    onEmojiConfigChange({
      ...emojiConfig,
      pairs: [
        ...emojiConfig.pairs,
        { id: `ep-${Date.now()}`, from: '', to: '' },
      ],
    });
  };

  const updateEmojiPair = (id: string, field: 'from' | 'to', value: string) => {
    onEmojiConfigChange({
      ...emojiConfig,
      pairs: emojiConfig.pairs.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
    });
  };

  const removeEmojiPair = (id: string) => {
    const filtered = emojiConfig.pairs.filter((p) => p.id !== id);
    onEmojiConfigChange({
      ...emojiConfig,
      pairs: filtered.length ? filtered : [{ id: `ep-${Date.now()}`, from: '', to: '' }],
    });
  };

  return (
    <div id="editor-section" className="space-y-6">
      {/* Step 1: Content & Rules */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              01. {step1Title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{step1Hint}</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-[#0B2545] dark:text-amber-400 tabular-nums">
              {liveMatchCount}
            </span>
            <span>{lang === 'hi' ? 'matches mile' : 'matches detected'}</span>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="document-title-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {lang === 'hi' ? 'Document / PDF Title' : 'Document / PDF Title'}{' '}
                <span className="font-semibold text-red-600 dark:text-red-400">*</span>
                <span className="ml-1.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  ({lang === 'hi' ? 'Required' : 'Required'})
                </span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Title Size:</span>
                <button
                  type="button"
                  onClick={() =>
                    onFormatConfigChange({
                      ...formatConfig,
                      titleSize: Math.max(12, (formatConfig.titleSize || 16) - 2),
                    })
                  }
                  aria-label="Decrease title size"
                  className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  -
                </button>
                <select
                  value={formatConfig.titleSize || 16}
                  onChange={(e) =>
                    onFormatConfigChange({
                      ...formatConfig,
                      titleSize: Number(e.target.value),
                    })
                  }
                  aria-label="Title Font Size"
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {[12, 14, 16, 18, 20, 22, 24, 28, 32, 36].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    onFormatConfigChange({
                      ...formatConfig,
                      titleSize: Math.min(36, (formatConfig.titleSize || 16) + 2),
                    })
                  }
                  aria-label="Increase title size"
                  className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  +
                </button>
              </div>
            </div>
            <input
              id="document-title-input"
              ref={titleInputRef}
              type="text"
              required
              aria-required="true"
              aria-invalid={Boolean(titleError)}
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="e.g. Delta Air Lines (DL) — Cancellation & Refund Guide"
              className={`${inputCls} mt-1.5 ${
                titleError
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500'
                  : ''
              }`}
            />
            {titleError && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {titleError}
              </p>
            )}
          </div>

          {/* Formatting & Typography Toolbar */}
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyLinePrefix('# ', /^(#{1,3} |[-•] |\d+\.\s+)/)} className={toolBtnCls}>
                H1
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyLinePrefix('## ', /^(#{1,3} |[-•] |\d+\.\s+)/)} className={toolBtnCls}>
                H2
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyLinePrefix('### ', /^(#{1,3} |[-•] |\d+\.\s+)/)} className={toolBtnCls}>
                H3
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyLinePrefix('', /^(#{1,3} |[-•] |\d+\.\s+)/)} className={toolBtnCls}>
                Normal
              </button>
              <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyWrap('**')} className={`${toolBtnCls} font-bold`}>
                B
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyWrap('*')} className={`${toolBtnCls} italic`}>
                I
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyLinePrefix('- ', /^(#{1,3} |[-•] |\d+\.\s+)/)} className={toolBtnCls}>
                • List
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyLinePrefix('1. ', /^(#{1,3} |[-•] |\d+\.\s+)/)} className={toolBtnCls}>
                1. List
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insertSnippet('\n---\n')} className={toolBtnCls}>
                Divider
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertSnippet('{opt1|opt2}')}
                className={`${toolBtnCls} text-amber-700 dark:text-amber-300`}
                title="Insert Spintax variation"
              >
                <Sparkles className="mr-1 inline h-3 w-3" />
                Spintax
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  insertSnippet(
                    '\n\n## Frequently Asked Questions\n\n**Q: How do I manage my {{airline}} booking?**\nVisit {{domain}} and select Manage Booking with your {{iata}} confirmation code.\n'
                  )
                }
                className={toolBtnCls}
                title="Insert FAQ block at cursor"
              >
                <HelpCircle className="mr-1 inline h-3 w-3 text-[#0B2545] dark:text-amber-400" />
                + FAQ
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span>{lang === 'hi' ? 'Tokens:' : 'Insert token:'}</span>
                {['{{airline}}', '{{short}}', '{{iata}}', '{{domain}}'].map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertSnippet(tok)}
                    className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-700 hover:border-amber-400 hover:text-[#0B2545] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {tok}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={formatConfig.font}
                  onChange={(e) => onFormatConfigChange({ ...formatConfig, font: e.target.value as PdfFont })}
                  aria-label="PDF Font"
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {FONT_OPTIONS.map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  value={formatConfig.size}
                  onChange={(e) => onFormatConfigChange({ ...formatConfig, size: Number(e.target.value) })}
                  aria-label="Font Size"
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {SIZE_OPTIONS.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
                <div className="flex rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900" role="group" aria-label="Text alignment">
                  {ALIGN_OPTIONS.map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onFormatConfigChange({ ...formatConfig, align: val })}
                      className={`rounded px-2 py-0.5 text-xs font-medium cursor-pointer transition-colors ${
                        formatConfig.align === val
                          ? 'bg-[#0B2545] text-white dark:bg-amber-400 dark:text-[#0B2545]'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <textarea
              ref={textareaRef}
              aria-label={lang === 'hi' ? 'Source content editor' : 'Source content editor'}
              value={content}
              onChange={(e) => onContentChange(e.target.value)}
              rows={10}
              placeholder={
                lang === 'hi'
                  ? 'Apna content yahan paste karo... (# H1, ## H2, **bold**, *italic*, - list, {option1|option2} spintax sab supported hai)'
                  : 'Paste or write your source content here... (# H1, ## H2, **bold**, *italic*, - list, {option1|option2} spintax)'
              }
              className={`${inputCls} resize-y font-sans leading-relaxed`}
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'hi'
                ? 'Markdown (#, ##, **, *, -, 1., ---) preview aur PDF me format dikhayega; Rich Copy Docs/Word me format ke saath paste hoga.'
                : 'Markdown (#, ##, **, *, -, 1., ---) renders in preview and PDF; Rich Copy pastes cleanly into Google Docs & Word.'}
            </p>
          </div>

          {/* Structured FAQ Builder Section */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="h-4 w-4 text-[#0B2545] dark:text-amber-400" />
                <div>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    FAQ Section Builder
                  </span>
                  <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    ({faqConfig.items.filter((i) => i.question.trim() || i.answer.trim()).length})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={faqConfig.enabled}
                    onChange={(e) => {
                      const nextEnabled = e.target.checked;
                      onFaqConfigChange({ ...faqConfig, enabled: nextEnabled });
                      if (nextEnabled) setShowFaqPanel(true);
                    }}
                    className="h-4 w-4 rounded border-slate-300 accent-[#0B2545] dark:accent-amber-400"
                  />
                  <span>{lang === 'hi' ? 'Content me include karo' : 'Auto-append to content'}</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowFaqPanel((v) => !v)}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {showFaqPanel
                    ? 'Hide FAQs'
                    : lang === 'hi'
                      ? 'FAQs Add / Edit Karo'
                      : 'Manage FAQs'}
                </button>
              </div>
            </div>

            {showFaqPanel && (
              <div className="mt-3.5 space-y-3 border-t border-slate-200 pt-3.5 dark:border-slate-800">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {lang === 'hi' ? 'FAQ Heading' : 'FAQ Section Heading'}
                    </label>
                    <input
                      type="text"
                      aria-label="FAQ section heading"
                      value={faqConfig.heading}
                      onChange={(e) =>
                        onFaqConfigChange({ ...faqConfig, heading: e.target.value })
                      }
                      placeholder="Frequently Asked Questions"
                      className={`${inputCls} mt-1 text-xs`}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Format Style
                    </label>
                    <select
                      aria-label="FAQ format style"
                      value={faqConfig.style}
                      onChange={(e) =>
                        onFaqConfigChange({
                          ...faqConfig,
                          style: e.target.value as FaqFormatStyle,
                        })
                      }
                      className={`${inputCls} mt-1 text-xs`}
                    >
                      <option value="qa-bold">Q: / Answer</option>
                      <option value="numbered">Q1. / Ans:</option>
                      <option value="headings">H3 Headings</option>
                    </select>
                  </div>
                  <div className="flex items-end sm:col-span-3">
                    <button
                      type="button"
                      onClick={() => {
                        const starterFaqs = [
                          {
                            id: `faq-${Date.now()}-1`,
                            question: 'Can I cancel my {{airline}} flight within 24 hours?',
                            answer:
                              'Yes, {{short}} allows {free|risk-free} cancellation within 24 hours of booking on {{domain}} when booked at least 7 days prior to departure.',
                          },
                          {
                            id: `faq-${Date.now()}-2`,
                            question: 'How do I check {{iata}} flight status or manage my booking?',
                            answer:
                              'Visit {{domain}} and enter your 6-character confirmation code under Manage Trips to update seats, baggage, or itinerary details.',
                          },
                          {
                            id: `faq-${Date.now()}-3`,
                            question: 'Does {{airline}} charge a name correction fee?',
                            answer:
                              'Minor spelling {corrections|fixes} can usually be requested through {{short}} support before check-in; legal name changes may require documentation.',
                          },
                          {
                            id: `faq-${Date.now()}-4`,
                            question: 'How long do {{short}} refunds take to process?',
                            answer:
                              'Eligible credit card refunds from {{airline}} are typically processed within 7 business days, while other payment methods may take up to 20 days.',
                          },
                        ];
                        onFaqConfigChange({
                          ...faqConfig,
                          enabled: true,
                          items: starterFaqs,
                        });
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0B2545] hover:border-amber-400 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-amber-400"
                    >
                      {lang === 'hi' ? '4 Sample FAQs Load' : 'Load 4 Sample FAQs'}
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {faqConfig.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                          FAQ #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const next = [...faqConfig.items];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              onFaqConfigChange({ ...faqConfig, items: next });
                            }}
                            aria-label="Move FAQ up"
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30 cursor-pointer dark:hover:bg-slate-800"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === faqConfig.items.length - 1}
                            onClick={() => {
                              const next = [...faqConfig.items];
                              [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                              onFaqConfigChange({ ...faqConfig, items: next });
                            }}
                            aria-label="Move FAQ down"
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30 cursor-pointer dark:hover:bg-slate-800"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const filtered = faqConfig.items.filter((f) => f.id !== item.id);
                              onFaqConfigChange({
                                ...faqConfig,
                                items: filtered.length
                                  ? filtered
                                  : [{ id: `faq-${Date.now()}`, question: '', answer: '' }],
                              });
                            }}
                            aria-label="Remove FAQ"
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        aria-label={`FAQ ${idx + 1} question`}
                        value={item.question}
                        onChange={(e) =>
                          onFaqConfigChange({
                            ...faqConfig,
                            items: faqConfig.items.map((f) =>
                              f.id === item.id ? { ...f, question: e.target.value } : f
                            ),
                          })
                        }
                        placeholder={
                          lang === 'hi'
                            ? 'Question likho (e.g. How to cancel {{airline}} ticket?)'
                            : 'Question (supports {{airline}}, {{iata}}, spintax)'
                        }
                        className={`${inputCls} text-xs font-medium`}
                      />
                      <textarea
                        aria-label={`FAQ ${idx + 1} answer`}
                        value={item.answer}
                        onChange={(e) =>
                          onFaqConfigChange({
                            ...faqConfig,
                            items: faqConfig.items.map((f) =>
                              f.id === item.id ? { ...f, answer: e.target.value } : f
                            ),
                          })
                        }
                        rows={2}
                        placeholder={
                          lang === 'hi'
                            ? 'Answer likho...'
                            : 'Answer (supports {{short}}, {{domain}}, {spintax|options})'
                        }
                        className={`${inputCls} mt-2 resize-y text-xs`}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onFaqConfigChange({
                        ...faqConfig,
                        enabled: true,
                        items: [
                          ...faqConfig.items,
                          { id: `faq-${Date.now()}`, question: '', answer: '' },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {lang === 'hi' ? 'Naya FAQ Add Karo' : 'Add FAQ Item'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const md = formatFaqMarkdown(faqConfig);
                      if (!md) return;
                      const nextContent = content.trimEnd()
                        ? `${content.trimEnd()}\n\n---\n\n${md}`
                        : md;
                      onContentChange(nextContent);
                      onFaqConfigChange({ ...faqConfig, enabled: false });
                    }}
                    className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-amber-400 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-amber-400"
                  >
                    {lang === 'hi' ? 'Content Editor me Merge Karo' : 'Insert into Content Editor'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Multi-Field Source Matching */}
          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {lang === 'hi' ? 'Source Airline / OTA Details (Jisko replace karna hai)' : 'Source Terms to Replace'}
              </h3>
              <button
                type="button"
                onClick={handleAutoDetectSource}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B2545] hover:underline cursor-pointer dark:text-amber-400"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'Content se auto-detect karo' : 'Auto-detect from content'}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="source-primary-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Primary Airline / OTA Name *
                </label>
                <input
                  id="source-primary-name"
                  type="text"
                  value={sourceConfig.primaryName}
                  onChange={(e) => onSourceConfigChange({ ...sourceConfig, primaryName: e.target.value })}
                  placeholder="e.g. Delta Air Lines"
                  className={`${inputCls} mt-1`}
                />
              </div>
              <div>
                <label
                  htmlFor="source-short-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Short / Brand Name (optional)
                </label>
                <input
                  id="source-short-name"
                  type="text"
                  value={sourceConfig.shortName}
                  onChange={(e) => onSourceConfigChange({ ...sourceConfig, shortName: e.target.value })}
                  placeholder="e.g. Delta"
                  className={`${inputCls} mt-1`}
                />
              </div>
              <div>
                <label
                  htmlFor="source-iata-code"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Source IATA Code (optional)
                </label>
                <input
                  id="source-iata-code"
                  type="text"
                  value={sourceConfig.iataCode}
                  onChange={(e) => onSourceConfigChange({ ...sourceConfig, iataCode: e.target.value })}
                  placeholder="e.g. DL"
                  className={`${inputCls} mt-1 font-mono`}
                />
              </div>
              <div>
                <label
                  htmlFor="source-domain"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Source Website / Domain (optional)
                </label>
                <input
                  id="source-domain"
                  type="text"
                  value={sourceConfig.domain}
                  onChange={(e) => onSourceConfigChange({ ...sourceConfig, domain: e.target.value })}
                  placeholder="e.g. delta.com"
                  className={`${inputCls} mt-1 font-mono`}
                />
              </div>
            </div>

            {/* Matching Behavior Toggles */}
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-300">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={sourceConfig.wholeWord}
                  onChange={(e) => onSourceConfigChange({ ...sourceConfig, wholeWord: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0B2545] dark:accent-amber-400"
                />
                <span>
                  {lang === 'hi' ? 'Whole-word match (ANA se Canada kharab na ho)' : 'Whole-word match (prevents partial word bugs)'}
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={sourceConfig.preserveCase}
                  onChange={(e) => onSourceConfigChange({ ...sourceConfig, preserveCase: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0B2545] dark:accent-amber-400"
                />
                <span>{lang === 'hi' ? 'Preserve UPPER/lowercase' : 'Preserve UPPER/lowercase'}</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={sourceConfig.caseSensitive}
                  onChange={(e) => onSourceConfigChange({ ...sourceConfig, caseSensitive: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0B2545] dark:accent-amber-400"
                />
                <span>{lang === 'hi' ? 'Case-sensitive' : 'Case-sensitive'}</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={sourceConfig.enableSpintax}
                  onChange={(e) => onSourceConfigChange({ ...sourceConfig, enableSpintax: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0B2545] dark:accent-amber-400"
                />
                <span>{lang === 'hi' ? 'Spintax {a|b} enable karo' : 'Enable {spintax|variations}'}</span>
              </label>
            </div>

            {/* Extra Custom Find & Replace Rules */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {lang === 'hi'
                    ? 'Extra Find & Replace Rules (Phone, Email, Hub, etc.)'
                    : 'Extra Find & Replace Rules (Phone, Email, City, etc.)'}
                </span>
                <button
                  type="button"
                  onClick={addExtraRule}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {lang === 'hi' ? 'Rule Add Karo' : 'Add Rule'}
                </button>
              </div>

              {extraRules.length > 0 && (
                <div className="mt-2.5 space-y-2">
                  {extraRules.map((rule) => (
                    <div key={rule.id} className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        aria-label="Find term"
                        value={rule.find}
                        onChange={(e) => updateExtraRule(rule.id, { find: e.target.value })}
                        placeholder="Find (e.g. 1-800-221-1212)"
                        className={`${baseInputCls} min-w-[130px] flex-1`}
                      />
                      <span className="shrink-0 text-slate-500" aria-hidden="true">→</span>
                      <input
                        type="text"
                        aria-label="Replace term"
                        value={rule.replace}
                        onChange={(e) => updateExtraRule(rule.id, { replace: e.target.value })}
                        placeholder="Replace with (or {{iata}})"
                        className={`${baseInputCls} min-w-[130px] flex-1`}
                      />
                      <label className="flex shrink-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <input
                          type="checkbox"
                          checked={rule.wholeWord}
                          onChange={(e) => updateExtraRule(rule.id, { wholeWord: e.target.checked })}
                          className="accent-[#0B2545]"
                        />
                        Word
                      </label>
                      <button
                        type="button"
                        onClick={() => removeExtraRule(rule.id)}
                        aria-label="Remove rule"
                        className="shrink-0 rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Step 3: Advanced Emoji & Symbol Studio */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              03. {step3Title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{step3Hint}</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={emojiConfig.applyScope || 'both'}
              onChange={(e) =>
                onEmojiConfigChange({ ...emojiConfig, applyScope: e.target.value as EmojiScope })
              }
              aria-label="Emoji transform scope"
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="both">{lang === 'hi' ? 'Title + Body dono' : 'Title + Body'}</option>
              <option value="body">{lang === 'hi' ? 'Sirf Body' : 'Body Only'}</option>
              <option value="title">{lang === 'hi' ? 'Sirf Title' : 'Title Only'}</option>
            </select>

            <button
              type="button"
              onClick={() => setShowEmojiPalette((s) => !s)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Smile className="h-3.5 w-3.5 text-amber-500" />
              <span>Emoji Picker</span>
            </button>
          </div>
        </div>

        {/* Auto-Detected Emojis in Content */}
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>
                {lang === 'hi' ? 'Content me mile emojis:' : 'Detected in content:'}
              </span>
              <span className="font-mono font-semibold text-[#0B2545] dark:text-amber-400 tabular-nums">
                {totalDetectedEmojiCount}
              </span>
            </div>
            {detectedEmojis.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const existingFrom = new Set(
                    emojiConfig.pairs.map((p) => p.from.trim()).filter(Boolean)
                  );
                  const newPairs = detectedEmojis
                    .filter((d) => !existingFrom.has(d.emoji))
                    .map((d, i) => ({
                      id: `det-${Date.now()}-${i}`,
                      from: d.emoji,
                      to: '',
                    }));
                  const cleanedExisting = emojiConfig.pairs.filter((p) => p.from.trim());
                  onEmojiConfigChange({
                    ...emojiConfig,
                    mode: 'pairs',
                    pairs: [...cleanedExisting, ...newPairs],
                  });
                }}
                className="text-xs font-medium text-[#0B2545] hover:underline cursor-pointer dark:text-amber-400"
              >
                {lang === 'hi' ? 'Sabko remap list me daalo' : 'Populate all for remap'}
              </button>
            )}
          </div>

          {detectedEmojis.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {detectedEmojis.map((d) => (
                <button
                  key={d.emoji}
                  type="button"
                  onClick={() => {
                    const exists = emojiConfig.pairs.some((p) => p.from.trim() === d.emoji);
                    const nextPairs = exists
                      ? emojiConfig.pairs
                      : [
                          ...emojiConfig.pairs.filter((p) => p.from.trim()),
                          { id: `det-${Date.now()}`, from: d.emoji, to: '' },
                        ];
                    onEmojiConfigChange({
                      ...emojiConfig,
                      mode: 'pairs',
                      pairs: nextPairs,
                    });
                  }}
                  title={lang === 'hi' ? 'Remap karne ke liye click karo' : 'Click to remap this emoji'}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs hover:border-amber-400 cursor-pointer dark:border-slate-700 dark:bg-slate-900"
                >
                  <span>{d.emoji}</span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    ×{d.count}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'hi'
                ? 'Abhi content me koi emoji nahi mila. Emoji Picker se quick insert kar sakte ho.'
                : 'No emojis found in current text. Use the Emoji Picker to insert aviation & support icons.'}
            </p>
          )}
        </div>

        {/* Toggleable Aviation & Support Emoji Quick-Insert / Pick Palette */}
        {showEmojiPalette && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/40 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium">
                {activePairTargetId
                  ? lang === 'hi'
                    ? 'Active remap row me emoji daalne ke liye click karo'
                    : 'Click an emoji to append to the selected remap target'
                  : lang === 'hi'
                    ? 'Editor me cursor par insert karne ke liye click karo'
                    : 'Click an emoji to insert into content at cursor'}
              </span>
              {activePairTargetId && (
                <button
                  type="button"
                  onClick={() => setActivePairTargetId(null)}
                  className="text-xs font-medium text-[#0B2545] hover:underline cursor-pointer dark:text-amber-400"
                >
                  {lang === 'hi' ? 'Editor mode' : 'Insert to editor'}
                </button>
              )}
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AVIATION_EMOJI_GROUPS.map((grp) => (
                <div key={grp.label} className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {grp.label}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {grp.emojis.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          if (activePairTargetId && emojiConfig.mode === 'pairs') {
                            const targetPair = emojiConfig.pairs.find((p) => p.id === activePairTargetId);
                            if (targetPair) {
                              const nextVal = targetPair.to
                                ? `${targetPair.to}|${em}`
                                : em;
                              updateEmojiPair(activePairTargetId, 'to', nextVal);
                              return;
                            }
                          }
                          if (emojiConfig.mode === 'rotate') {
                            onEmojiConfigChange({
                              ...emojiConfig,
                              rotationPool: `${emojiConfig.rotationPool} ${em}`.trim(),
                            });
                            return;
                          }
                          insertSnippet(em);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-sm hover:border-amber-400 hover:bg-amber-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4 Emoji Operation Modes */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              ['keep', lang === 'hi' ? 'Keep Original' : 'Keep Original'],
              ['pairs', lang === 'hi' ? 'Remap Specific' : 'Remap Specific'],
              ['rotate', lang === 'hi' ? 'Rotate Pool' : 'Rotate Pool'],
              ['all', lang === 'hi' ? 'Replace / Strip' : 'Replace / Strip'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onEmojiConfigChange({ ...emojiConfig, mode })}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                emojiConfig.mode === mode
                  ? 'border-[#0B2545] bg-[#0B2545] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2545]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Mode 1: Remap Specific Pairs (supports pipe variations!) */}
        {emojiConfig.mode === 'pairs' && (
          <div className="mt-4 space-y-2.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'hi'
                ? 'Tip: Target me pipe (🛫|🛩️|✈️) likhne par har airline version ko alag random emoji milega; khali chhodne par delete hoga.'
                : 'Tip: Use pipe alternatives (🛫|🛩️|✈️) to vary emojis per airline; leave target blank to remove.'}
            </p>
            {emojiConfig.pairs.map((pair) => (
              <div key={pair.id} className="flex w-full min-w-0 items-center gap-2">
                <input
                  type="text"
                  aria-label="Source emoji"
                  value={pair.from}
                  onChange={(e) => updateEmojiPair(pair.id, 'from', e.target.value)}
                  placeholder="✈️"
                  className={`${baseInputCls} w-16 sm:w-20 shrink-0 text-center`}
                />
                <span className="shrink-0 text-slate-500" aria-hidden="true">→</span>
                <input
                  type="text"
                  aria-label="Target replacement emoji"
                  value={pair.to}
                  onFocus={() => setActivePairTargetId(pair.id)}
                  onChange={(e) => updateEmojiPair(pair.id, 'to', e.target.value)}
                  placeholder={lang === 'hi' ? 'Naya emoji ya 🛫|🛩️ (khali = hatao)' : 'New emoji or 🛫|🛩️ (blank = remove)'}
                  className={`${baseInputCls} min-w-0 flex-1`}
                />
                <button
                  type="button"
                  onClick={() => removeEmojiPair(pair.id)}
                  aria-label="Remove emoji pair"
                  className="shrink-0 rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer dark:text-slate-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addEmojiPair}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              {lang === 'hi' ? 'Aur emoji row add karo' : 'Add emoji pair'}
            </button>
          </div>
        )}

        {/* Mode 2: Rotate Pool across Airlines */}
        {emojiConfig.mode === 'rotate' && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="emoji-rotation-pool"
                className="text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {lang === 'hi'
                  ? 'Emoji Rotation Pool (Har airline version ko unique emoji combo milega)'
                  : 'Emoji Rotation Pool (Rotates deterministically per airline version)'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ROTATION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onEmojiConfigChange({ ...emojiConfig, rotationPool: preset.pool })
                    }
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700 hover:border-amber-400 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <RefreshCw className="h-3 w-3 text-amber-500" />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <input
              id="emoji-rotation-pool"
              type="text"
              value={emojiConfig.rotationPool}
              onChange={(e) =>
                onEmojiConfigChange({ ...emojiConfig, rotationPool: e.target.value })
              }
              placeholder="✈️ 🛫 🛬 🎫 🌍"
              className={inputCls}
            />
          </div>
        )}

        {/* Mode 3: Replace or Strip All */}
        {emojiConfig.mode === 'all' && (
          <div className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="emoji-replace-all"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                {lang === 'hi'
                  ? 'Saare emoji is se replace karo (khali = sab remove)'
                  : 'Replace all emojis with (leave empty to remove all)'}
              </label>
              <input
                id="emoji-replace-all"
                type="text"
                value={emojiConfig.replaceAllWith}
                onChange={(e) =>
                  onEmojiConfigChange({ ...emojiConfig, replaceAllWith: e.target.value })
                }
                placeholder={lang === 'hi' ? 'e.g. • ya khali chhodo' : 'e.g. • or leave blank'}
                className={`${inputCls} mt-1.5`}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={emojiConfig.stripToTextLabels}
                onChange={(e) =>
                  onEmojiConfigChange({ ...emojiConfig, stripToTextLabels: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 accent-[#0B2545] dark:accent-amber-400"
              />
              <span>
                {lang === 'hi'
                  ? 'Known emojis ko Text Labels me badlo (✈️ → [Flight], 📞 → [Phone], ✅ → [Yes])'
                  : 'Convert known emojis to clean text labels (✈️ → [Flight], 📞 → [Phone], ✅ → [Yes])'}
              </span>
            </label>
          </div>
        )}

        {/* Global Emoji Cleanup Option */}
        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={emojiConfig.dedupeConsecutive}
              onChange={(e) =>
                onEmojiConfigChange({ ...emojiConfig, dedupeConsecutive: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 accent-[#0B2545] dark:accent-amber-400"
            />
            <span>
              {lang === 'hi'
                ? 'Lagatar repeat hone wale emojis saaf karo (✈️✈️✈️ → ✈️)'
                : 'Deduplicate consecutive identical emojis (✈️✈️✈️ → ✈️)'}
            </span>
          </label>
        </div>
      </section>
    </div>
  );
};
