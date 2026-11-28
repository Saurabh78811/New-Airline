import {
  AirlineEntry,
  EmojiConfig,
  ExtraReplaceRule,
  FaqConfig,
  FormatConfig,
  GeneratedVersion,
  SourceMatchConfig,
  TextSegment,
} from '../types';

// Build actual Unicode emoji regex cleanly
const EMOJI_CORE_REGEX =
  /[\u{1F1E6}-\u{1F1FF}]{2}|[#*0-9]\uFE0F?\u20E3|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\p{Emoji_Modifier}|\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F?))*/u;

const EMOJI_GLOBAL_REGEX = new RegExp(`(?:${EMOJI_CORE_REGEX.source})[ \\t]?`, 'gu');
const EMOJI_EXTRACT_REGEX = new RegExp(EMOJI_CORE_REGEX.source, 'gu');

const stripVariationSelector = (str: string) => str.replace(/\uFE0F/g, '');

const EMOJI_TEXT_LABELS: Record<string, string> = {
  '✈': '[Flight]',
  '🛫': '[Departure]',
  '🛬': '[Arrival]',
  '💺': '[Seat]',
  '🎫': '[Ticket]',
  '🎟': '[Pass]',
  '🧳': '[Baggage]',
  '🛂': '[Passport]',
  '🌍': '[Global]',
  '🌎': '[Global]',
  '🌏': '[Global]',
  '📞': '[Phone]',
  '☎': '[Phone]',
  '📱': '[Mobile]',
  '💬': '[Chat]',
  '📧': '[Email]',
  '✉': '[Email]',
  '🔗': '[Link]',
  '✅': '[Yes]',
  '✔': '[Check]',
  '❌': '[No]',
  '⚠': '[Warning]',
  'ℹ': '[Info]',
  '💡': '[Tip]',
  '📌': '[Note]',
  '⭐': '[Star]',
  '🌟': '[Featured]',
  '⏰': '[Time]',
  '🕒': '[Hours]',
  '📅': '[Date]',
  '💳': '[Payment]',
  '💰': '[Refund]',
  '💵': '[Fee]',
  '🔄': '[Change]',
  '📋': '[Policy]',
  '🛡': '[Protection]',
  '🔒': '[Secure]',
  '🚀': '[Fast]',
  '👉': '->',
  '➡': '->',
  '🔥': '[Important]',
};

export interface DetectedEmoji {
  emoji: string;
  count: number;
}

export function detectEmojisInText(text: string): DetectedEmoji[] {
  if (!text) return [];
  const matches = text.match(EMOJI_EXTRACT_REGEX);
  if (!matches) return [];
  const map = new Map<string, { emoji: string; count: number }>();
  for (const raw of matches) {
    const key = stripVariationSelector(raw);
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(key, { emoji: raw, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function parseEmojiList(input: string): string[] {
  if (!input) return [];
  const matches = input.match(EMOJI_EXTRACT_REGEX);
  return matches ? Array.from(new Set(matches)) : [];
}

export function applyEmojiTransform(
  text: string,
  config: EmojiConfig,
  seedKey = 'default'
): string {
  if (!text) return text;
  let result = text;

  if (config.dedupeConsecutive) {
    // Collapse repeated identical consecutive emojis (e.g., ✈️✈️✈️ -> ✈️)
    result = result.replace(
      new RegExp(`(${EMOJI_CORE_REGEX.source})(?:[ \\t]*\\1)+`, 'gu'),
      '$1'
    );
  }

  if (config.mode === 'keep') return result;

  if (config.mode === 'rotate') {
    const pool = parseEmojiList(config.rotationPool);
    if (pool.length === 0) return result;
    let idx = 0;
    return result.replace(EMOJI_GLOBAL_REGEX, (match) => {
      const trailingSpace = /[ \t]$/.test(match) ? match.slice(-1) : '';
      const pick = pool[hashString(`${seedKey}:erot:${idx++}`) % pool.length];
      return pick + trailingSpace;
    });
  }

  let pairMap: Map<string, string> | null = null;
  if (config.mode === 'pairs') {
    pairMap = new Map<string, string>();
    for (const pair of config.pairs) {
      const matched = pair.from.match(EMOJI_CORE_REGEX);
      if (matched) {
        pairMap.set(stripVariationSelector(matched[0]), pair.to);
      }
    }
    if (pairMap.size === 0) return result;
  }

  let pairOccur = 0;
  return result.replace(EMOJI_GLOBAL_REGEX, (match) => {
    const trailingSpace = /[ \t]$/.test(match) ? match.slice(-1) : '';
    const emoji = trailingSpace ? match.slice(0, -1) : match;
    const norm = stripVariationSelector(emoji);

    if (pairMap) {
      if (!pairMap.has(norm)) return match;
      let replacement = pairMap.get(norm)!;
      // Support pipe-separated alternatives in pair target (e.g. "🛫|🛩️|✈️")
      if (replacement.includes('|')) {
        const opts = replacement.split('|').map((s) => s.trim()).filter(Boolean);
        if (opts.length > 0) {
          replacement = opts[hashString(`${seedKey}:epair:${pairOccur++}`) % opts.length];
        }
      }
      if (replacement === '') return '';
      return replacement + trailingSpace;
    }

    // Mode === 'all'
    if (config.stripToTextLabels) {
      const label = EMOJI_TEXT_LABELS[norm];
      if (label) return label + trailingSpace;
    }
    if (config.replaceAllWith === '') return '';
    return config.replaceAllWith + trailingSpace;
  });
}

// Deterministic hash for consistent spintax choice per airline
function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function resolveSpintax(text: string, seedKey: string): string {
  if (!text.includes('{')) return text;
  let counter = 0;
  // Resolve innermost spintax groups iteratively (supports nested groups safely)
  let current = text;
  const pattern = /\{([^{}|]+(?:\|[^{}|]+)+)\}/g;
  for (let pass = 0; pass < 3; pass++) {
    let replacedInPass = false;
    current = current.replace(pattern, (_, group: string) => {
      replacedInPass = true;
      const options = group.split('|');
      const idx = hashString(`${seedKey}:${pass}:${counter++}`) % options.length;
      return options[idx];
    });
    if (!replacedInPass) break;
  }
  return current;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchCase(sourceMatch: string, target: string): string {
  if (!sourceMatch || !target) return target;
  if (sourceMatch.length > 1 && sourceMatch === sourceMatch.toUpperCase() && /[A-Z]/.test(sourceMatch)) {
    return target.toUpperCase();
  }
  if (sourceMatch === sourceMatch.toLowerCase() && /[a-z]/.test(sourceMatch)) {
    return target.toLowerCase();
  }
  return target;
}

interface CompiledRule {
  find: string;
  replace: string;
  label: string;
  wholeWord: boolean;
  caseSensitive: boolean;
  preserveCase: boolean;
}

function buildRulesForAirline(
  airline: AirlineEntry,
  source: SourceMatchConfig,
  extraRules: ExtraReplaceRule[]
): CompiledRule[] {
  const rules: CompiledRule[] = [];

  // Token placeholders always supported
  rules.push(
    { find: '{{airline}}', replace: airline.name, label: 'Token {{airline}}', wholeWord: false, caseSensitive: false, preserveCase: false },
    { find: '{{short}}', replace: airline.shortName || airline.name, label: 'Token {{short}}', wholeWord: false, caseSensitive: false, preserveCase: false },
    { find: '{{iata}}', replace: airline.iata || 'XX', label: 'Token {{iata}}', wholeWord: false, caseSensitive: false, preserveCase: false },
    { find: '{{code}}', replace: airline.iata || 'XX', label: 'Token {{code}}', wholeWord: false, caseSensitive: false, preserveCase: false },
    { find: '{{domain}}', replace: airline.domain || '', label: 'Token {{domain}}', wholeWord: false, caseSensitive: false, preserveCase: false },
    { find: '{{region}}', replace: airline.region || 'Global', label: 'Token {{region}}', wholeWord: false, caseSensitive: false, preserveCase: false }
  );

  if (source.primaryName.trim()) {
    rules.push({
      find: source.primaryName.trim(),
      replace: airline.name,
      label: 'Primary Name',
      wholeWord: source.wholeWord,
      caseSensitive: source.caseSensitive,
      preserveCase: source.preserveCase,
    });
  }

  if (
    source.shortName.trim() &&
    source.shortName.trim().toLowerCase() !== source.primaryName.trim().toLowerCase()
  ) {
    rules.push({
      find: source.shortName.trim(),
      replace: airline.shortName || airline.name,
      label: 'Short Name',
      wholeWord: source.wholeWord,
      caseSensitive: source.caseSensitive,
      preserveCase: source.preserveCase,
    });
  }

  if (source.iataCode.trim() && airline.iata.trim()) {
    rules.push({
      find: source.iataCode.trim(),
      replace: airline.iata.trim(),
      label: 'IATA Code',
      wholeWord: true,
      caseSensitive: source.caseSensitive,
      preserveCase: source.preserveCase,
    });
  }

  if (source.domain.trim() && airline.domain.trim()) {
    rules.push({
      find: source.domain.trim(),
      replace: airline.domain.trim(),
      label: 'Domain',
      wholeWord: source.wholeWord,
      caseSensitive: false,
      preserveCase: true,
    });
  }

  for (const extra of extraRules) {
    if (extra.find.trim()) {
      rules.push({
        find: extra.find.trim(),
        replace: extra.replace,
        label: 'Custom Rule',
        wholeWord: extra.wholeWord,
        caseSensitive: extra.caseSensitive,
        preserveCase: source.preserveCase,
      });
    }
  }

  // Sort longest match first so "Delta Air Lines" matches before "Delta"
  return rules
    .filter((r) => r.find.length > 0 && r.replace !== undefined)
    .sort((a, b) => b.find.length - a.find.length);
}

/**
 * Single-pass segmented replacement so replaced text is never re-matched
 * and exact diff segments are captured for highlighting.
 */
export function replaceWithSegments(
  input: string,
  rules: CompiledRule[]
): { output: string; segments: TextSegment[]; count: number } {
  if (!input || rules.length === 0) {
    return { output: input, segments: input ? [{ text: input }] : [], count: 0 };
  }

  interface MatchCandidate {
    start: number;
    end: number;
    matchedText: string;
    rule: CompiledRule;
  }

  const candidates: MatchCandidate[] = [];

  for (const rule of rules) {
    const escaped = escapeRegex(rule.find);
    const pattern = rule.wholeWord
      ? `(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`
      : escaped;
    const flags = rule.caseSensitive ? 'g' : 'gi';
    let regex: RegExp;
    try {
      regex = new RegExp(pattern, flags);
    } catch {
      continue;
    }

    let m: RegExpExecArray | null;
    while ((m = regex.exec(input)) !== null) {
      if (m[0].length === 0) break;
      candidates.push({
        start: m.index,
        end: m.index + m[0].length,
        matchedText: m[0],
        rule,
      });
    }
  }

  if (candidates.length === 0) {
    return { output: input, segments: [{ text: input }], count: 0 };
  }

  // Prefer earlier start; on tie prefer longer match (rules are already longest-first)
  candidates.sort((a, b) => a.start - b.start || b.end - a.end);

  const accepted: MatchCandidate[] = [];
  let cursor = 0;
  for (const c of candidates) {
    if (c.start >= cursor) {
      accepted.push(c);
      cursor = c.end;
    }
  }

  const segments: TextSegment[] = [];
  let pos = 0;
  let output = '';

  for (const match of accepted) {
    if (match.start > pos) {
      const plainChunk = input.slice(pos, match.start);
      segments.push({ text: plainChunk });
      output += plainChunk;
    }
    const replacementText = match.rule.preserveCase
      ? matchCase(match.matchedText, match.rule.replace)
      : match.rule.replace;
    segments.push({
      text: replacementText,
      replaced: true,
      ruleLabel: match.rule.label,
    });
    output += replacementText;
    pos = match.end;
  }

  if (pos < input.length) {
    const tail = input.slice(pos);
    segments.push({ text: tail });
    output += tail;
  }

  return { output, segments, count: accepted.length };
}

export function countSourceMatches(
  text: string,
  title: string,
  source: SourceMatchConfig,
  extraRules: ExtraReplaceRule[]
): number {
  const combined = `${title}\n${text}`;
  const dummyAirline: AirlineEntry = {
    id: 'dummy',
    name: 'TARGET',
    shortName: 'TARGET',
    iata: 'XX',
    domain: 'target.com',
    category: 'Airline',
    selected: true,
  };
  const rules = buildRulesForAirline(dummyAirline, source, extraRules);
  return replaceWithSegments(combined, rules).count;
}

export function stripMarkdownToPlain(markdown: string): string {
  return markdown
    .replace(/\r\n?/g, '\n')
    .replace(/^#{1,3} /gm, '')
    .replace(/^---+$/gm, '────────────────────────')
    .replace(/^- /gm, '• ')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineHtml(line: string): string {
  let html = escapeHtml(line);
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+?)\*/g, '<em>$1</em>');
  return html;
}

export function markdownToHtml(markdown: string, title = ''): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];

  if (title.trim()) {
    out.push(`<h1>${escapeHtml(title.trim())}</h1>`);
  }

  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      out.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      out.push('</ol>');
      inOl = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      closeLists();
      out.push('<p><br/></p>');
      continue;
    }
    if (/^---+$/.test(trimmed)) {
      closeLists();
      out.push('<hr/>');
      continue;
    }
    const hMatch = trimmed.match(/^(#{1,3}) (.*)$/);
    if (hMatch) {
      closeLists();
      const level = hMatch[1].length;
      out.push(`<h${level}>${formatInlineHtml(hMatch[2])}</h${level}>`);
      continue;
    }
    if (/^[-•] /.test(trimmed)) {
      if (inOl) {
        out.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        out.push('<ul>');
        inUl = true;
      }
      out.push(`<li>${formatInlineHtml(trimmed.slice(2))}</li>`);
      continue;
    }
    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (inUl) {
        out.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        out.push('<ol>');
        inOl = true;
      }
      out.push(`<li>${formatInlineHtml(olMatch[1])}</li>`);
      continue;
    }
    closeLists();
    out.push(`<p>${formatInlineHtml(trimmed)}</p>`);
  }
  closeLists();
  return out.join('');
}

function computeUniquenessPercent(originalPlain: string, generatedPlain: string): number {
  const tokenize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

  const wordsA = tokenize(originalPlain);
  const wordsB = tokenize(generatedPlain);
  if (wordsA.length === 0 || wordsB.length === 0) return 0;

  const shingles = (words: string[]) => {
    const set = new Set<string>();
    if (words.length < 3) {
      words.forEach((w) => set.add(w));
      return set;
    }
    for (let i = 0; i <= words.length - 3; i++) {
      set.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
    }
    return set;
  };

  const setA = shingles(wordsA);
  const setB = shingles(wordsB);
  let intersection = 0;
  for (const item of setB) {
    if (setA.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  if (union === 0) return 0;
  const similarity = intersection / union;
  return Math.max(1, Math.min(100, Math.round((1 - similarity) * 100)));
}

export function generateVersionForAirline(
  airline: AirlineEntry,
  rawTitle: string,
  rawContent: string,
  sourceConfig: SourceMatchConfig,
  extraRules: ExtraReplaceRule[],
  emojiConfig: EmojiConfig,
  formatConfig: FormatConfig
): GeneratedVersion {
  const rules = buildRulesForAirline(airline, sourceConfig, extraRules);

  const spinnedTitle = sourceConfig.enableSpintax
    ? resolveSpintax(rawTitle, `${airline.id}:title`)
    : rawTitle;
  const spinnedContent = sourceConfig.enableSpintax
    ? resolveSpintax(rawContent, `${airline.id}:body`)
    : rawContent;

  const scope = emojiConfig.applyScope || 'both';
  const emojiTitle =
    scope === 'both' || scope === 'title'
      ? applyEmojiTransform(spinnedTitle, emojiConfig, `${airline.id}:title`).trim()
      : spinnedTitle.trim();
  const emojiContent =
    scope === 'both' || scope === 'body'
      ? applyEmojiTransform(spinnedContent, emojiConfig, `${airline.id}:body`)
      : spinnedContent;

  const titleRes = replaceWithSegments(emojiTitle, rules);
  const bodyRes = replaceWithSegments(emojiContent, rules);

  const plainBody = stripMarkdownToPlain(bodyRes.output);
  const plainTitle = stripMarkdownToPlain(titleRes.output).trim();
  const fullPlainText = plainTitle ? `${plainTitle}\n\n${plainBody}` : plainBody;
  const htmlContent = markdownToHtml(bodyRes.output, plainTitle);

  const charCount = plainBody.length;
  const wordCount = plainBody.trim() ? plainBody.trim().split(/\s+/).length : 0;
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 360));
  const originalPlain = stripMarkdownToPlain(rawContent);
  const uniquenessPercent = computeUniquenessPercent(originalPlain, plainBody);

  return {
    id: airline.id,
    airline,
    title: titleRes.output.trim(),
    titleSegments: titleRes.segments,
    markdownText: bodyRes.output,
    bodySegments: bodyRes.segments,
    plainText: plainBody,
    fullPlainText,
    htmlContent,
    fmt: { ...formatConfig },
    charCount,
    wordCount,
    replacementCount: titleRes.count + bodyRes.count,
    uniquenessPercent,
    estimatedPages,
  };
}

export function extractSourceHintFromText(text: string): Partial<SourceMatchConfig> | null {
  if (!text.trim()) return null;
  // Simple heuristic to auto-detect common airline mentions if source is empty
  const common = [
    { name: 'Delta Air Lines', short: 'Delta', iata: 'DL', domain: 'delta.com' },
    { name: 'American Airlines', short: 'American', iata: 'AA', domain: 'aa.com' },
    { name: 'United Airlines', short: 'United', iata: 'UA', domain: 'united.com' },
    { name: 'Southwest Airlines', short: 'Southwest', iata: 'WN', domain: 'southwest.com' },
    { name: 'JetBlue Airways', short: 'JetBlue', iata: 'B6', domain: 'jetblue.com' },
    { name: 'British Airways', short: 'British Airways', iata: 'BA', domain: 'britishairways.com' },
    { name: 'Emirates', short: 'Emirates', iata: 'EK', domain: 'emirates.com' },
    { name: 'Air India', short: 'Air India', iata: 'AI', domain: 'airindia.com' },
    { name: 'Expedia', short: 'Expedia', iata: 'OTA', domain: 'expedia.com' },
  ];
  const lower = text.toLowerCase();
  for (const item of common) {
    if (lower.includes(item.name.toLowerCase())) {
      return {
        primaryName: item.name,
        shortName: item.short,
        iataCode: item.iata,
        domain: item.domain,
      };
    }
  }
  return null;
}

export function formatFaqMarkdown(faqConfig?: FaqConfig): string {
  if (!faqConfig) return '';
  const validItems = faqConfig.items.filter(
    (item) => item.question.trim() || item.answer.trim()
  );
  if (validItems.length === 0) return '';

  const heading = faqConfig.heading.trim() || 'Frequently Asked Questions';
  const blocks = validItems.map((item, idx) => {
    const q = item.question.trim();
    const a = item.answer.trim();
    if (faqConfig.style === 'headings') {
      return `### ${q}\n${a}`;
    }
    if (faqConfig.style === 'numbered') {
      return `**Q${idx + 1}. ${q}**\n**Ans:** ${a}`;
    }
    return `**Q: ${q}**\n${a}`;
  });

  return `## ${heading}\n\n${blocks.join('\n\n')}`;
}

export function combineContentWithFaq(content: string, faqConfig?: FaqConfig): string {
  if (!faqConfig?.enabled) return content;
  const faqMd = formatFaqMarkdown(faqConfig);
  if (!faqMd) return content;
  const base = content.trimEnd();
  return base ? `${base}\n\n---\n\n${faqMd}` : faqMd;
}
