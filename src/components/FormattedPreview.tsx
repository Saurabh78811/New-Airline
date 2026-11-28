import React from 'react';
import { FormatConfig, PdfFont } from '../types';

const FONT_CLASS: Record<PdfFont, string> = {
  helvetica: 'font-sans',
  times: 'font-serif',
  courier: 'font-mono',
};

const HEADING_DELTA = [0, 5, 3, 1.5];

interface FormattedPreviewProps {
  markdown: string;
  fmt: FormatConfig;
  highlightTerms?: string[];
  showHighlights?: boolean;
  maxHeightClass?: string;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderTextWithHighlights(
  text: string,
  highlightRegex: RegExp | null,
  keyPrefix: string
): React.ReactNode {
  if (!highlightRegex || !text) return text;
  const parts = text.split(highlightRegex);
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <mark
          key={`${keyPrefix}-h-${idx}`}
          className="rounded-sm bg-amber-200/80 px-0.5 text-slate-950 dark:bg-amber-400/30 dark:text-amber-100"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function renderInlineMarkdown(
  line: string,
  highlightRegex: RegExp | null,
  lineKey: string
): React.ReactNode {
  const boldParts = line.split('**');
  return boldParts.map((bPart, bIdx) => {
    const isBold = bIdx % 2 === 1;
    const italicParts = bPart.split('*');
    const children = italicParts.map((iPart, iIdx) => {
      if (!iPart) return null;
      const isItalic = iIdx % 2 === 1;
      const content = renderTextWithHighlights(iPart, highlightRegex, `${lineKey}-${bIdx}-${iIdx}`);
      if (isItalic) {
        return (
          <em key={`${lineKey}-${bIdx}-${iIdx}`} className="italic">
            {content}
          </em>
        );
      }
      return <React.Fragment key={`${lineKey}-${bIdx}-${iIdx}`}>{content}</React.Fragment>;
    });

    if (isBold) {
      return (
        <strong key={`${lineKey}-b-${bIdx}`} className="font-semibold text-slate-950 dark:text-white">
          {children}
        </strong>
      );
    }
    return <React.Fragment key={`${lineKey}-r-${bIdx}`}>{children}</React.Fragment>;
  });
}

export const FormattedPreview: React.FC<FormattedPreviewProps> = ({
  markdown,
  fmt,
  highlightTerms = [],
  showHighlights = false,
  maxHeightClass = 'max-h-72',
}) => {
  const toPx = (pt: number) => `${(pt * 4) / 3}px`;

  const highlightRegex = React.useMemo(() => {
    if (!showHighlights) return null;
    const cleaned = Array.from(
      new Set(highlightTerms.map((t) => t.trim()).filter((t) => t.length >= 2))
    ).sort((a, b) => b.length - a.length);
    if (!cleaned.length) return null;
    try {
      return new RegExp(`(${cleaned.map(escapeRegExp).join('|')})`, 'gi');
    } catch {
      return null;
    }
  }, [highlightTerms, showHighlights]);

  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');

  return (
    <div
      className={`${maxHeightClass} overflow-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50/70 p-4 leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 ${FONT_CLASS[fmt.font]}`}
      style={{ fontSize: toPx(fmt.size), textAlign: fmt.align }}
    >
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (/^---+$/.test(trimmed)) {
          return (
            <hr
              key={idx}
              className="my-3 border-slate-300 dark:border-slate-700"
            />
          );
        }

        const hMatch = rawLine.match(/^(#{1,3}) (.*)$/);
        if (hMatch) {
          const level = hMatch[1].length;
          return (
            <div
              key={idx}
              className="mt-2 mb-1 font-bold text-[#0B2545] dark:text-amber-300"
              style={{
                fontSize: toPx(fmt.size + HEADING_DELTA[level]),
                textAlign: fmt.align === 'justify' ? 'left' : fmt.align,
              }}
            >
              {renderInlineMarkdown(hMatch[2], highlightRegex, `h-${idx}`)}
            </div>
          );
        }

        const bulletMatch = rawLine.match(/^[-•] (.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2" style={{ textAlign: 'left' }}>
              <span className="select-none text-amber-600 dark:text-amber-400">•</span>
              <span className="min-w-0 flex-1">
                {renderInlineMarkdown(bulletMatch[1], highlightRegex, `ul-${idx}`)}
              </span>
            </div>
          );
        }

        const olMatch = rawLine.match(/^(\d+\.)\s+(.*)$/);
        if (olMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2" style={{ textAlign: 'left' }}>
              <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-400">
                {olMatch[1]}
              </span>
              <span className="min-w-0 flex-1">
                {renderInlineMarkdown(olMatch[2], highlightRegex, `ol-${idx}`)}
              </span>
            </div>
          );
        }

        if (rawLine === '') {
          return (
            <div key={idx} className="h-2.5" aria-hidden="true" />
          );
        }

        return (
          <div key={idx}>
            {renderInlineMarkdown(rawLine, highlightRegex, `p-${idx}`)}
          </div>
        );
      })}
    </div>
  );
};
