import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { GeneratedVersion, PdfConfig, PdfFont, TextAlign } from '../types';

const EMOJI_FONT_STACK =
  '"Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

// Allow standard Latin-1 + smart punctuation + common typography symbols as native PDF text
const NATIVE_TEXT_REGEX =
  /^[\u0000-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]+$/;

const emojiDataUrlCache = new Map<string, string>();

function getEmojiPng(grapheme: string): string | null {
  if (emojiDataUrlCache.has(grapheme)) {
    return emojiDataUrlCache.get(grapheme) || null;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.font = `72px ${EMOJI_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(grapheme, 48, 52);
    const url = canvas.toDataURL('image/png');
    if (!url || !url.startsWith('data:image/png')) return null;
    emojiDataUrlCache.set(grapheme, url);
    return url;
  } catch {
    return null;
  }
}

function getEmojiKey(grapheme: string): string {
  return (
    'g' +
    Array.from(grapheme)
      .map((ch) => (ch.codePointAt(0) ?? 0).toString(16))
      .join('-')
  );
}

function splitGraphemes(str: string): string[] {
  const SegmenterCtor = (Intl as unknown as { Segmenter?: new (loc?: string, opts?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (SegmenterCtor) {
    return Array.from(
      new SegmenterCtor(undefined, { granularity: 'grapheme' }).segment(str),
      (s) => s.segment
    );
  }
  return Array.from(str);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 11,
      parseInt(clean[1] + clean[1], 16) || 37,
      parseInt(clean[2] + clean[2], 16) || 69,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 11,
      parseInt(clean.slice(2, 4), 16) || 37,
      parseInt(clean.slice(4, 6), 16) || 69,
    ];
  }
  return [11, 37, 69];
}

export function sanitizeFileName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '')
    .trim()
    .replace(/\.pdf$/i, '')
    .trim();
}

interface Piece {
  s: string;
  b?: boolean;
  it?: boolean;
  img?: boolean;
  gap?: boolean;
  w: number;
}

interface LayoutLine {
  ind: number;
  pcs: Piece[];
  w: number;
  last?: boolean;
}

function setDocFont(doc: jsPDF, font: PdfFont, bold: boolean, italic: boolean) {
  let style = 'normal';
  if (bold && italic) style = 'bolditalic';
  else if (bold) style = 'bold';
  else if (italic) style = 'italic';
  doc.setFont(font, style);
}

function parseInlineRuns(
  line: string,
  baseBold: boolean
): Array<{ text: string; bold: boolean; italic: boolean }> {
  const runs: Array<{ text: string; bold: boolean; italic: boolean }> = [];
  const boldParts = line.split('**');
  boldParts.forEach((bPart, bIdx) => {
    const isBold = baseBold || bIdx % 2 === 1;
    const italicParts = bPart.split('*');
    italicParts.forEach((iPart, iIdx) => {
      if (!iPart) return;
      const isItalic = iIdx % 2 === 1;
      runs.push({ text: iPart, bold: isBold, italic: isItalic });
    });
  });
  return runs;
}

function layoutParagraph(
  doc: jsPDF,
  text: string,
  fontSize: number,
  baseBold: boolean,
  maxWidth: number,
  font: PdfFont,
  extraIndentMm = 0
): (LayoutLine | null)[] {
  setDocFont(doc, font, baseBold, false);
  doc.setFontSize(fontSize);
  const glyphHeight = fontSize * 0.3528 * 1.15;
  const spaceW = doc.getTextWidth(' ');

  const measureToken = (token: string, bold: boolean, italic: boolean): Piece[] => {
    setDocFont(doc, font, bold, italic);
    const pcs: Piece[] = [];
    let buffer = '';
    for (const gr of splitGraphemes(token)) {
      if (NATIVE_TEXT_REGEX.test(gr)) {
        buffer += gr;
      } else {
        if (buffer) {
          pcs.push({ s: buffer, b: bold, it: italic, w: doc.getTextWidth(buffer) });
          buffer = '';
        }
        pcs.push({ img: true, s: gr, w: glyphHeight });
      }
    }
    if (buffer) {
      pcs.push({ s: buffer, b: bold, it: italic, w: doc.getTextWidth(buffer) });
    }
    return pcs;
  };

  const lines: (LayoutLine | null)[] = [];
  const rawLines = text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');

  for (const rawLine of rawLines) {
    if (!rawLine.trim()) {
      lines.push(null);
      continue;
    }

    const leadingSpaces = rawLine.match(/^ */)?.[0].length ?? 0;
    const indent = Math.min(leadingSpaces * spaceW + extraIndentMm, maxWidth / 2);
    const availW = maxWidth - indent;

    let current: LayoutLine = { ind: indent, pcs: [], w: 0 };

    const flushLine = () => {
      while (current.pcs.length && current.pcs[current.pcs.length - 1].gap) {
        const popped = current.pcs.pop()!;
        current.w -= popped.w;
      }
      lines.push(current);
      current = { ind: indent, pcs: [], w: 0 };
    };

    const tokens: Array<{ t: string; b: boolean; it: boolean }> = [];
    for (const run of parseInlineRuns(rawLine.trimStart(), baseBold)) {
      const parts = run.text.match(/\S+|\s+/g) || [];
      for (const p of parts) {
        tokens.push({ t: p, b: run.bold, it: run.italic });
      }
    }

    for (const tok of tokens) {
      if (/^\s/.test(tok.t)) {
        if (current.pcs.length) {
          const w = tok.t.length * spaceW;
          current.pcs.push({ gap: true, s: ' ', w });
          current.w += w;
        }
        continue;
      }
      const pieces = measureToken(tok.t, tok.b, tok.it);
      const totalW = pieces.reduce((acc, p) => acc + p.w, 0);
      const groups =
        totalW > availW
          ? splitGraphemes(tok.t).map((g) => measureToken(g, tok.b, tok.it))
          : [pieces];

      for (const grp of groups) {
        const gw = grp.reduce((acc, p) => acc + p.w, 0);
        if (current.w + gw > availW && current.pcs.some((p) => !p.gap)) {
          flushLine();
        }
        for (const piece of grp) {
          current.pcs.push(piece);
        }
        current.w += gw;
      }
    }

    flushLine();
    if (lines.length && lines[lines.length - 1]) {
      lines[lines.length - 1]!.last = true;
    }
  }

  return lines;
}

const HEADING_OFFSETS = [0, 5, 3, 1.5];

const MARGIN_MM: Record<string, number> = {
  narrow: 12,
  normal: 18,
  wide: 25,
};

const LINE_SPACING_MULT: Record<string, number> = {
  compact: 0.46,
  normal: 0.545,
  relaxed: 0.66,
};

function interpolateImageTokens(text: string, version: GeneratedVersion): string {
  if (!text) return '';
  return text
    .replace(/\{\{airline\}\}/gi, version.airline.name)
    .replace(/\{\{short\}\}/gi, version.airline.shortName || version.airline.name)
    .replace(/\{\{iata\}\}/gi, version.airline.iata || '')
    .replace(/\{\{code\}\}/gi, version.airline.iata || '')
    .replace(/\{\{domain\}\}/gi, version.airline.domain || '')
    .replace(/\{\{region\}\}/gi, version.airline.region || 'Global');
}

function drawPageBackgroundAndDecor(
  doc: jsPDF,
  pdfConfig: PdfConfig,
  version?: GeneratedVersion
) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = MARGIN_MM[pdfConfig.marginPreset || 'normal'] ?? 18;

  // Optional subtle page tint
  if (pdfConfig.pageBgColor && pdfConfig.pageBgColor.toUpperCase() !== '#FFFFFF') {
    const [bgr, bgg, bgb] = hexToRgb(pdfConfig.pageBgColor);
    doc.setFillColor(bgr, bgg, bgb);
    doc.rect(0, 0, pageW, pageH, 'F');
  }

  // Optional outer page border
  if (pdfConfig.pageBorder) {
    const [ar, ag, ab] = hexToRgb(pdfConfig.accentColor);
    doc.setDrawColor(ar, ag, ab);
    doc.setLineWidth(0.35);
    doc.rect(8, 8, pageW - 16, pageH - 16);
    doc.setLineWidth(0.2);
  }

  // Optional diagonal watermark
  if (pdfConfig.watermarkText?.trim()) {
    const wmText = version
      ? interpolateImageTokens(pdfConfig.watermarkText.trim(), version)
      : pdfConfig.watermarkText.trim();
    doc.saveGraphicsState();
    try {
      const GStateCtor = (doc as unknown as { GState?: new (opts: { opacity: number }) => unknown }).GState;
      if (GStateCtor) {
        doc.setGState(new GStateCtor({ opacity: 0.08 }) as never);
      }
    } catch {
      // Fallback light color if GState unavailable
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(42);
    doc.setTextColor(148, 163, 184);
    doc.text(wmText.toUpperCase(), pageW / 2, pageH / 2, {
      align: 'center',
      angle: 35,
    });
    doc.restoreGraphicsState();
  }

  void marginX;
}

function renderPdfImageBlock(
  doc: jsPDF,
  pdfConfig: PdfConfig,
  version: GeneratedVersion,
  cursor: { y: number },
  marginX: number,
  maxWidth: number,
  topStart: number,
  bottomLimit: number,
  drawHeaderFn: () => void
) {
  const img = pdfConfig.image;
  if (!img?.dataUrl) return;

  const imgW = (maxWidth * (img.widthPercent || 50)) / 100;
  const ratio = img.aspectRatio > 0 ? img.aspectRatio : 1.6;
  let imgH = imgW / ratio;
  // Cap height so image never exceeds usable page height
  const maxAllowedH = (bottomLimit - topStart) * 0.65;
  let finalW = imgW;
  if (imgH > maxAllowedH) {
    imgH = maxAllowedH;
    finalW = imgH * ratio;
  }

  const captionHeight = img.caption?.trim() ? 6 : 0;
  if (cursor.y + imgH + captionHeight > bottomLimit) {
    doc.addPage();
    drawPageBackgroundAndDecor(doc, pdfConfig, version);
    cursor.y = topStart;
    drawHeaderFn();
  }

  let x = marginX;
  if (img.align === 'center') x = marginX + (maxWidth - finalW) / 2;
  else if (img.align === 'right') x = marginX + (maxWidth - finalW);

  const fmt = img.dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
  try {
    doc.addImage(img.dataUrl, fmt, x, cursor.y, finalW, imgH, undefined, 'FAST');
    cursor.y += imgH + 2.5;
  } catch {
    return;
  }

  if (img.caption?.trim()) {
    const cap = interpolateImageTokens(img.caption.trim(), version);
    doc.setFont(version.fmt.font, 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    const capW = doc.getTextWidth(cap);
    let capX = marginX;
    if (img.align === 'center') capX = marginX + Math.max(0, (maxWidth - capW) / 2);
    else if (img.align === 'right') capX = marginX + Math.max(0, maxWidth - capW);
    doc.text(cap, capX, cursor.y + 2);
    cursor.y += 5;
  }
  cursor.y += 3;
}

function renderVersionToPdf(
  doc: jsPDF,
  version: GeneratedVersion,
  pdfConfig: PdfConfig,
  pageRangeCollector?: { airline: string; iata: string; startPage: number }[]
) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = MARGIN_MM[pdfConfig.marginPreset || 'normal'] ?? 18;
  const maxWidth = pageW - marginX * 2;
  const topStart = pdfConfig.includeHeader ? 26 : Math.max(16, marginX);
  const bottomLimit = pdfConfig.includeFooter ? pageH - 20 : pageH - Math.max(14, marginX);

  const [ar, ag, ab] = hexToRgb(pdfConfig.accentColor);
  const [br, bg, bb] = hexToRgb(pdfConfig.bodyColor || '#1E293B');
  const spacingMult = LINE_SPACING_MULT[pdfConfig.lineSpacing || 'normal'] ?? 0.545;

  drawPageBackgroundAndDecor(doc, pdfConfig, version);

  const startPage = doc.getNumberOfPages();
  if (pageRangeCollector) {
    pageRangeCollector.push({
      airline: version.airline.name,
      iata: version.airline.iata,
      startPage,
    });
  }

  const cursor = { y: topStart };
  const font = version.fmt.font;
  const baseSize = version.fmt.size;
  const align: TextAlign = version.fmt.align;
  const headingAlign: TextAlign = align === 'justify' ? 'left' : align;

  const drawHeaderLogo = (x: number, y: number, maxLogoH = 7.5): number => {
    if (!pdfConfig.image?.dataUrl || pdfConfig.image.position !== 'header-logo') return 0;
    const logoW = Math.min(maxLogoH * (pdfConfig.image.aspectRatio || 1), 24);
    const fmt = pdfConfig.image.dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
    try {
      doc.addImage(pdfConfig.image.dataUrl, fmt, x, y, logoW, maxLogoH, undefined, 'FAST');
      return logoW + 3;
    } catch {
      return 0;
    }
  };

  const drawPageChrome = () => {
    if (pdfConfig.includeHeader) {
      doc.setFillColor(ar, ag, ab);
      doc.rect(marginX, 11, maxWidth, 0.45, 'F');
      const textOffsetX = drawHeaderLogo(marginX, 12.5, 7.5);

      doc.setFont(font, 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(ar, ag, ab);
      doc.text(
        `${version.airline.name}${version.airline.iata ? ` (${version.airline.iata})` : ''}`,
        marginX + textOffsetX,
        17
      );
      if (version.airline.domain) {
        doc.setFont(font, 'normal');
        doc.setTextColor(100, 116, 139);
        const domW = doc.getTextWidth(version.airline.domain);
        doc.text(version.airline.domain, pageW - marginX - domW, 17);
      }
    }
  };

  // Template Banner on first page of version
  if (pdfConfig.template === 'executive') {
    doc.setFillColor(ar, ag, ab);
    doc.rect(0, 0, pageW, 13, 'F');
    const logoOffset = drawHeaderLogo(marginX, 2.5, 8);
    doc.setFont(font, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text(
      `${version.airline.name.toUpperCase()}  ·  ${version.airline.iata || 'CARRIER BRIEF'}`,
      marginX + logoOffset,
      8.5
    );
    cursor.y = Math.max(cursor.y, 22);
  } else if (pdfConfig.template === 'boarding') {
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(marginX, 12, maxWidth, 18, 2, 2, 'FD');
    doc.setFillColor(ar, ag, ab);
    doc.rect(marginX, 12, 3, 18, 'F');
    const logoOffset = drawHeaderLogo(marginX + 6, 16, 10);
    doc.setFont(font, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(ar, ag, ab);
    doc.text(version.airline.name, marginX + 7 + logoOffset, 19.5);
    doc.setFont(font, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      [version.airline.iata, version.airline.domain, version.airline.region]
        .filter(Boolean)
        .join('  ·  '),
      marginX + 7 + logoOffset,
      25.5
    );
    cursor.y = 37;
  } else if (pdfConfig.template === 'minimal') {
    doc.setFillColor(ar, ag, ab);
    doc.rect(marginX, 12, 22, 1.2, 'F');
    if (pdfConfig.image?.dataUrl && pdfConfig.image.position === 'header-logo') {
      drawHeaderLogo(pageW - marginX - 18, 10, 8.5);
    }
    cursor.y = 22;
  } else if (pdfConfig.template === 'bordered') {
    doc.setDrawColor(ar, ag, ab);
    doc.setLineWidth(0.45);
    doc.rect(10, 10, pageW - 20, pageH - 20);
    doc.setLineWidth(0.2);
    drawPageChrome();
  } else {
    drawPageChrome();
  }

  const renderLines = (
    lines: (LayoutLine | null)[],
    fontSize: number,
    baseBold: boolean,
    lineHeightMm: number,
    textAlign: TextAlign,
    color: [number, number, number],
    bulletPrefix?: string
  ) => {
    const glyphSize = fontSize * 0.3528 * 1.15;
    let firstNonNull = true;

    for (const line of lines) {
      if (cursor.y + lineHeightMm > bottomLimit) {
        doc.addPage();
        drawPageBackgroundAndDecor(doc, pdfConfig, version);
        cursor.y = topStart;
        drawPageChrome();
      }
      if (line) {
        const baselineY = cursor.y + lineHeightMm * 0.78;
        const availW = maxWidth - line.ind;
        let x = marginX + line.ind;
        let justifyExtra = 0;

        if (textAlign === 'center') {
          x += Math.max(0, (availW - line.w) / 2);
        } else if (textAlign === 'right') {
          x += Math.max(0, availW - line.w);
        } else if (textAlign === 'justify' && !line.last) {
          setDocFont(doc, font, baseBold, false);
          doc.setFontSize(fontSize);
          const gaps = line.pcs.filter((p) => p.gap).length;
          const delta = gaps ? (availW - line.w) / gaps : 0;
          if (delta > 0 && delta <= doc.getTextWidth(' ') * 3) {
            justifyExtra = delta;
          }
        }

        doc.setTextColor(color[0], color[1], color[2]);

        if (bulletPrefix && firstNonNull) {
          setDocFont(doc, font, true, false);
          doc.setFontSize(fontSize);
          doc.text(bulletPrefix, marginX + 1.5, baselineY);
          firstNonNull = false;
        }

        for (const piece of line.pcs) {
          if (piece.img) {
            const emojiUrl = getEmojiPng(piece.s);
            if (emojiUrl) {
              try {
                doc.addImage(
                  emojiUrl,
                  'PNG',
                  x,
                  baselineY - glyphSize * 0.82,
                  glyphSize,
                  glyphSize,
                  getEmojiKey(piece.s),
                  'FAST'
                );
              } catch {
                // Skip glyph image if jsPDF rejects image payload
              }
            }
          } else if (!piece.gap) {
            setDocFont(doc, font, Boolean(piece.b), Boolean(piece.it));
            doc.setFontSize(fontSize);
            doc.text(piece.s, x, baselineY);
          }
          x += piece.w + (piece.gap ? justifyExtra : 0);
        }
      }
      cursor.y += lineHeightMm;
    }
  };

  if (pdfConfig.image?.dataUrl && pdfConfig.image.position === 'top-banner') {
    renderPdfImageBlock(
      doc,
      pdfConfig,
      version,
      cursor,
      marginX,
      maxWidth,
      topStart,
      bottomLimit,
      drawPageChrome
    );
  }

  if (version.title.trim()) {
    const cleanTitle = version.title.trim().replace(/^#{1,3}\s+/, '');
    const titleSize = version.fmt.titleSize || 16;
    const titleLines = layoutParagraph(doc, cleanTitle, titleSize, true, maxWidth, font);
    renderLines(titleLines, titleSize, true, titleSize * 0.54, 'left', [ar, ag, ab]);
    cursor.y += 4;
  }

  if (pdfConfig.image?.dataUrl && pdfConfig.image.position === 'below-title') {
    renderPdfImageBlock(
      doc,
      pdfConfig,
      version,
      cursor,
      marginX,
      maxWidth,
      topStart,
      bottomLimit,
      drawPageChrome
    );
  }

  const rawParagraphs = version.markdownText.replace(/\r\n?/g, '\n').split('\n');
  for (const para of rawParagraphs) {
    const trimmed = para.trim();
    if (/^---+$/.test(trimmed)) {
      if (cursor.y + 6 > bottomLimit) {
        doc.addPage();
        drawPageBackgroundAndDecor(doc, pdfConfig, version);
        cursor.y = topStart;
        drawPageChrome();
      }
      cursor.y += 2;
      doc.setDrawColor(203, 213, 225);
      doc.line(marginX, cursor.y, pageW - marginX, cursor.y);
      cursor.y += 4;
      continue;
    }

    const hMatch = para.match(/^(#{1,3}) (.*)$/);
    if (hMatch) {
      const hSize = baseSize + HEADING_OFFSETS[hMatch[1].length];
      if (cursor.y > topStart) cursor.y += 2;
      const lines = layoutParagraph(doc, hMatch[2], hSize, true, maxWidth, font);
      renderLines(lines, hSize, true, hSize * 0.54, headingAlign, [ar, ag, ab]);
      cursor.y += 1.2;
      continue;
    }

    const bulletMatch = para.match(/^[-•] (.*)$/);
    if (bulletMatch) {
      const lines = layoutParagraph(doc, bulletMatch[1], baseSize, false, maxWidth, font, 6);
      renderLines(lines, baseSize, false, baseSize * spacingMult, 'left', [br, bg, bb], '•');
      continue;
    }

    const olMatch = para.match(/^(\d+\.)\s+(.*)$/);
    if (olMatch) {
      const lines = layoutParagraph(doc, olMatch[2], baseSize, false, maxWidth, font, 8);
      renderLines(lines, baseSize, false, baseSize * spacingMult, 'left', [br, bg, bb], olMatch[1]);
      continue;
    }

    const lines = layoutParagraph(doc, para, baseSize, false, maxWidth, font);
    renderLines(lines, baseSize, false, baseSize * spacingMult, align, [br, bg, bb]);
  }

  if (pdfConfig.image?.dataUrl && pdfConfig.image.position === 'bottom') {
    cursor.y += 3;
    renderPdfImageBlock(
      doc,
      pdfConfig,
      version,
      cursor,
      marginX,
      maxWidth,
      topStart,
      bottomLimit,
      drawPageChrome
    );
  }
}

function addPageNumbersFooter(doc: jsPDF, pdfConfig: PdfConfig) {
  if (!pdfConfig.includeFooter) return;
  const totalPages = doc.getNumberOfPages();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = MARGIN_MM[pdfConfig.marginPreset || 'normal'] ?? 18;
  const rawBrand = pdfConfig.customFooterText?.trim() || 'Airlines Content Replacer Studio';

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageH - 14, pageW - marginX, pageH - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const label = `Page ${i} of ${totalPages}`;
    const lw = doc.getTextWidth(label);
    const maxFooterW = pageW - marginX * 2 - lw - 6;
    let footerBrand = rawBrand;
    while (footerBrand.length > 3 && doc.getTextWidth(footerBrand) > maxFooterW) {
      footerBrand = footerBrand.slice(0, -4) + '...';
    }
    doc.text(footerBrand, marginX, pageH - 9);
    doc.text(label, pageW - marginX - lw, pageH - 9);
  }
}

function createBasePdf(pdfConfig: PdfConfig, title: string, subject: string, keywords: string) {
  const doc = new jsPDF({
    format: pdfConfig.paperSize,
    orientation: pdfConfig.orientation || 'portrait',
    unit: 'mm',
    compress: true,
    putOnlyUsedFonts: true,
  });
  doc.setProperties({
    title: title || 'Airlines Content Package',
    subject: subject.slice(0, 200),
    keywords,
    creator: 'Airlines Content Replacer Pro',
  });
  return doc;
}

function toPdfBlob(doc: jsPDF): Blob {
  const raw = doc.output('blob');
  if (raw instanceof Blob && raw.type === 'application/pdf') return raw;
  return new Blob([raw], { type: 'application/pdf' });
}

export function buildSinglePdfBlob(version: GeneratedVersion, pdfConfig: PdfConfig): Blob {
  const doc = createBasePdf(
    pdfConfig,
    version.title || `${version.airline.name} Guide`,
    version.plainText,
    `${version.airline.name}, ${version.airline.iata}, ${version.airline.domain}`
  );
  renderVersionToPdf(doc, version, pdfConfig);
  addPageNumbersFooter(doc, pdfConfig);
  return toPdfBlob(doc);
}

export function downloadSinglePdf(version: GeneratedVersion, index: number, pdfConfig: PdfConfig) {
  const blob = buildSinglePdfBlob(version, pdfConfig);
  const base = (sanitizeFileName(pdfConfig.fileName) || 'airlines-content').replace(/[-\s]+$/, '');
  const rawSlug = sanitizeFileName(version.airline.shortName || version.airline.name)
    .toLowerCase()
    .replace(/\s+/g, '-');
  const slug = rawSlug || `carrier-${index + 1}`;
  triggerDownload(blob, `${base}-${index + 1}-${slug}.pdf`);
}

export async function downloadCombinedPdf(
  versions: GeneratedVersion[],
  pdfConfig: PdfConfig,
  onProgress?: (pct: number) => void
) {
  if (!versions.length) return;
  const doc = createBasePdf(
    pdfConfig,
    pdfConfig.fileName || `${versions.length} Airline Content Versions`,
    versions.map((v) => v.airline.name).join(', '),
    versions.map((v) => v.airline.name).join(', ')
  );

  const tocEntries: { airline: string; iata: string; startPage: number }[] = [];
  if (pdfConfig.includeToc && versions.length > 1) {
    // Reserve page 1 for Table of Contents
    doc.addPage();
  }

  const shouldYield = versions.length > 25;
  for (let i = 0; i < versions.length; i++) {
    if (i > 0) doc.addPage();
    renderVersionToPdf(doc, versions[i], pdfConfig, tocEntries);
    if (onProgress) onProgress(Math.round(((i + 1) / versions.length) * 100));
    if (shouldYield && i % 10 === 9) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (pdfConfig.includeToc && versions.length > 1) {
    doc.setPage(1);
    drawPageBackgroundAndDecor(doc, pdfConfig);
    const [ar, ag, ab] = hexToRgb(pdfConfig.accentColor);
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFillColor(ar, ag, ab);
    doc.rect(0, 0, pageW, 24, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text('Content Directory & Index', 18, 15.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`${versions.length} carrier versions generated`, 18, 33);

    const rowHeight = tocEntries.length > 30 ? 6 : 7;
    const rowsPerCol = Math.max(1, Math.floor((pageH - 22 - 43) / rowHeight));
    const useTwoCols = tocEntries.length > rowsPerCol;
    const colGap = 10;
    const colW = useTwoCols ? (pageW - 36 - colGap) / 2 : pageW - 36;

    for (let i = 0; i < tocEntries.length; i++) {
      const col = useTwoCols ? Math.floor(i / rowsPerCol) : 0;
      const row = useTwoCols ? i % rowsPerCol : i;
      if (col > 1) break;
      const xStart = 18 + col * (colW + colGap);
      const y = 43 + row * rowHeight;
      const entry = tocEntries[i];

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(useTwoCols ? 8.5 : 10);
      doc.setTextColor(15, 23, 42);
      const pgText = `p. ${entry.startPage}`;
      doc.setFont('helvetica', 'normal');
      const pw = doc.getTextWidth(pgText);

      doc.setFont('helvetica', 'bold');
      let label = `${String(i + 1).padStart(2, '0')}. ${entry.airline}${entry.iata ? ` (${entry.iata})` : ''}`;
      const maxLabelW = colW - pw - 6;
      while (label.length > 6 && doc.getTextWidth(label) > maxLabelW) {
        label = label.slice(0, -4) + '...';
      }
      doc.text(label, xStart, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(ar, ag, ab);
      doc.text(pgText, xStart + colW - pw, y);

      doc.setDrawColor(241, 245, 249);
      doc.line(xStart, y + 2, xStart + colW, y + 2);
    }
  }

  addPageNumbersFooter(doc, pdfConfig);
  const fileName = sanitizeFileName(pdfConfig.fileName) || 'airlines-content-combined';
  triggerDownload(toPdfBlob(doc), `${fileName}.pdf`);
}

export async function downloadAllPdfsAsZip(
  versions: GeneratedVersion[],
  pdfConfig: PdfConfig,
  onProgress?: (pct: number) => void
) {
  if (!versions.length) return;
  const zip = new JSZip();
  const base = (sanitizeFileName(pdfConfig.fileName) || 'airlines-content').replace(/[-\s]+$/, '');

  const shouldYield = versions.length > 25;
  for (let i = 0; i < versions.length; i++) {
    const v = versions[i];
    const blob = buildSinglePdfBlob(v, pdfConfig);
    const rawSlug = sanitizeFileName(v.airline.shortName || v.airline.name)
      .toLowerCase()
      .replace(/\s+/g, '-');
    const slug = rawSlug || `carrier-${i + 1}`;
    zip.file(`${base}-${i + 1}-${slug}.pdf`, blob);
    if (onProgress) onProgress(Math.round(((i + 1) / versions.length) * 85));
    if (shouldYield && i % 10 === 9) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob', mimeType: 'application/zip' });
  if (onProgress) onProgress(100);
  triggerDownload(zipBlob, `${base}-pdfs.zip`);
}

export async function downloadMarkdownZip(versions: GeneratedVersion[], baseName: string) {
  if (!versions.length) return;
  const zip = new JSZip();
  const base = (sanitizeFileName(baseName) || 'airlines-content').replace(/[-\s]+$/, '');
  versions.forEach((v, idx) => {
    const slug = sanitizeFileName(v.airline.shortName || v.airline.name)
      .toLowerCase()
      .replace(/\s+/g, '-');
    const md = v.title ? `# ${v.title}\n\n${v.markdownText}` : v.markdownText;
    zip.file(`${base}-${idx + 1}-${slug}.md`, md);
  });
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${base}-markdown.zip`);
}

export function downloadCsvExport(versions: GeneratedVersion[], baseName: string) {
  if (!versions.length) return;
  const escapeCsv = (val: string | number) => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const headers = [
    'Index',
    'Airline',
    'ShortName',
    'IATA',
    'Domain',
    'Title',
    'WordCount',
    'CharCount',
    'Replacements',
    'UniquenessPercent',
    'PlainText',
    'HTML',
  ];
  const rows = versions.map((v, i) =>
    [
      i + 1,
      v.airline.name,
      v.airline.shortName,
      v.airline.iata,
      v.airline.domain,
      v.title,
      v.wordCount,
      v.charCount,
      v.replacementCount,
      v.uniquenessPercent,
      v.fullPlainText,
      v.htmlContent,
    ]
      .map(escapeCsv)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const base = sanitizeFileName(baseName) || 'airlines-content';
  triggerDownload(blob, `${base}.csv`);
}

export function downloadJsonExport(versions: GeneratedVersion[], baseName: string) {
  if (!versions.length) return;
  const payload = versions.map((v, i) => ({
    index: i + 1,
    airline: v.airline.name,
    shortName: v.airline.shortName,
    iata: v.airline.iata,
    domain: v.airline.domain,
    category: v.airline.category,
    title: v.title,
    markdown: v.markdownText,
    plainText: v.fullPlainText,
    html: v.htmlContent,
    stats: {
      words: v.wordCount,
      chars: v.charCount,
      replacements: v.replacementCount,
      uniquenessPercent: v.uniquenessPercent,
    },
  }));
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const base = sanitizeFileName(baseName) || 'airlines-content';
  triggerDownload(blob, `${base}.json`);
}

function triggerDownload(blob: Blob, filename: string) {
  const nav = navigator as Navigator & { msSaveOrOpenBlob?: (b: Blob, n: string) => boolean };
  if (typeof nav.msSaveOrOpenBlob === 'function') {
    nav.msSaveOrOpenBlob(blob, filename);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
    URL.revokeObjectURL(url);
  }, 60_000);
}
