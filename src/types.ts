export type AppLanguage = 'en' | 'hi';

export interface AirlineEntry {
  id: string;
  name: string;
  shortName: string;
  iata: string;
  domain: string;
  category: 'Airline' | 'OTA' | 'Custom';
  region?: string;
  selected: boolean;
}

export interface ExtraReplaceRule {
  id: string;
  find: string;
  replace: string;
  wholeWord: boolean;
  caseSensitive: boolean;
}

export interface EmojiPair {
  id: string;
  from: string;
  to: string;
}

export type EmojiMode = 'keep' | 'pairs' | 'rotate' | 'all';
export type EmojiScope = 'both' | 'body' | 'title';

export interface EmojiConfig {
  mode: EmojiMode;
  pairs: EmojiPair[];
  replaceAllWith: string;
  rotationPool: string;
  stripToTextLabels: boolean;
  dedupeConsecutive: boolean;
  applyScope: EmojiScope;
}

export type PdfFont = 'helvetica' | 'times' | 'courier';
export type TextAlign = 'left' | 'justify' | 'center' | 'right';
export type PdfTemplate = 'editorial' | 'executive' | 'boarding' | 'minimal' | 'bordered';
export type PaperSize = 'a4' | 'letter';
export type PdfOrientation = 'portrait' | 'landscape';
export type PdfMarginPreset = 'narrow' | 'normal' | 'wide';
export type PdfLineSpacing = 'compact' | 'normal' | 'relaxed';
export type PdfImagePosition = 'top-banner' | 'below-title' | 'bottom' | 'header-logo';
export type PdfImageWidth = 25 | 50 | 75 | 100;

export interface PdfImageConfig {
  dataUrl: string;
  fileName: string;
  aspectRatio: number; // width / height
  position: PdfImagePosition;
  align: 'left' | 'center' | 'right';
  widthPercent: PdfImageWidth;
  caption: string;
}

export interface FormatConfig {
  font: PdfFont;
  size: number;
  titleSize: number;
  align: TextAlign;
}

export interface PdfConfig {
  fileName: string;
  paperSize: PaperSize;
  orientation: PdfOrientation;
  template: PdfTemplate;
  accentColor: string;
  bodyColor: string;
  pageBgColor: string;
  marginPreset: PdfMarginPreset;
  lineSpacing: PdfLineSpacing;
  includeHeader: boolean;
  includeFooter: boolean;
  customFooterText: string;
  includeToc: boolean;
  pageBorder: boolean;
  watermarkText: string;
  image?: PdfImageConfig | null;
}

export interface SourceMatchConfig {
  primaryName: string;
  shortName: string;
  iataCode: string;
  domain: string;
  wholeWord: boolean;
  caseSensitive: boolean;
  preserveCase: boolean;
  enableSpintax: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export type FaqFormatStyle = 'qa-bold' | 'numbered' | 'headings';

export interface FaqConfig {
  enabled: boolean;
  heading: string;
  style: FaqFormatStyle;
  items: FaqItem[];
}

export interface TextSegment {
  text: string;
  replaced?: boolean;
  ruleLabel?: string;
}

export interface GeneratedVersion {
  id: string;
  airline: AirlineEntry;
  title: string;
  titleSegments: TextSegment[];
  markdownText: string;
  bodySegments: TextSegment[];
  plainText: string;
  fullPlainText: string;
  htmlContent: string;
  fmt: FormatConfig;
  charCount: number;
  wordCount: number;
  replacementCount: number;
  uniquenessPercent: number;
  estimatedPages: number;
}

export interface SavedWorkspacePreset {
  id: string;
  name: string;
  updatedAt: string;
  title: string;
  content: string;
  sourceConfig: SourceMatchConfig;
  extraRules: ExtraReplaceRule[];
  emojiConfig: EmojiConfig;
  formatConfig: FormatConfig;
  pdfConfig: PdfConfig;
  faqConfig?: FaqConfig;
}
