import { AirlineEntry, AppLanguage } from '../types';

const makeId = (prefix: string, name: string) =>
  `${prefix}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

export const INITIAL_AIRLINES: Omit<AirlineEntry, 'selected'>[] = [
  { id: makeId('air', 'Delta Air Lines'), name: 'Delta Air Lines', shortName: 'Delta', iata: 'DL', domain: 'delta.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'American Airlines'), name: 'American Airlines', shortName: 'American', iata: 'AA', domain: 'aa.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'United Airlines'), name: 'United Airlines', shortName: 'United', iata: 'UA', domain: 'united.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'Southwest Airlines'), name: 'Southwest Airlines', shortName: 'Southwest', iata: 'WN', domain: 'southwest.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'JetBlue Airways'), name: 'JetBlue Airways', shortName: 'JetBlue', iata: 'B6', domain: 'jetblue.com', category: 'Airline', region: 'North America' },
];

export interface StarterContentTemplate {
  id: string;
  label: string;
  description: string;
  title: string;
  content: string;
  sourceName: string;
  shortName: string;
  iataCode: string;
  domain: string;
}

export const STARTER_TEMPLATES: StarterContentTemplate[] = [
  {
    id: 'cancellation-refund',
    label: 'Flight Cancellation & Refund Policy',
    description: 'Includes airline name, IATA code, domain, and spintax variations.',
    title: 'Delta Air Lines (DL) — Flight Cancellation & Refund Guide',
    sourceName: 'Delta Air Lines',
    shortName: 'Delta',
    iataCode: 'DL',
    domain: 'delta.com',
    content: `# How to Cancel or Change a Delta Air Lines Booking

Need to {modify|update|adjust} your upcoming trip with **Delta Air Lines**? Whether your plans changed unexpectedly or you booked within the 24-hour risk-free window, managing a **Delta** reservation (flight code **DL**) is {simple|straightforward|fast}.

## 24-Hour Risk-Free Cancellation
- Passengers who {purchase|book|reserve} a ticket directly via **delta.com** can cancel within **24 hours** of booking for a full refund.
- Applies to all fare classes as long as the departure date is at least 7 days away.

## Steps to Cancel Online
1. Visit **delta.com** and open *My Trips* / *Manage Booking*.
2. Enter your **DL** 6-character confirmation code and passenger last name.
3. Select *Modify Flight* → *Cancel Flight* and review any applicable travel credit or refund breakdown.

---

### Quick Support Tips
- Keep your booking reference and payment card handy before contacting **Delta Air Lines** support.
- Travel credits issued by **Delta** can be applied toward future itineraries on **delta.com**.`,
  },
  {
    id: 'baggage-checkin',
    label: 'Baggage Allowance & Check-In Guide',
    description: 'Structured guide with check-in deadlines and carry-on rules.',
    title: 'Delta Air Lines Baggage Policy & Online Check-In',
    sourceName: 'Delta Air Lines',
    shortName: 'Delta',
    iataCode: 'DL',
    domain: 'delta.com',
    content: `# Delta Air Lines Baggage & Check-In Overview

{Preparing|Getting ready} for your flight with **Delta Air Lines** (**DL**)? Review the latest cabin bag, checked luggage, and online check-in rules below to avoid airport {delays|surprises|fees}.

## Carry-On & Personal Item
- **1 standard carry-on bag** plus **1 personal item** (backpack, purse, or laptop sleeve) is included on most **Delta** fares.
- Ensure liquids follow standard 100 ml / 3.4 oz security rules.

## Online Check-In Window
1. Online check-in on **delta.com** opens **24 hours** prior to scheduled departure.
2. Download your mobile boarding pass or print a copy at the airport kiosk.
3. Arrive at the airport at least 2 hours early for domestic **DL** flights and 3 hours early for international departures.`,
  },
  {
    id: 'customer-support',
    label: 'Customer Service & Booking Assistance',
    description: 'Clean support contact & self-service guide with spintax.',
    title: 'How to Contact Delta Air Lines Customer Support',
    sourceName: 'Delta Air Lines',
    shortName: 'Delta',
    iataCode: 'DL',
    domain: 'delta.com',
    content: `# Reaching Delta Air Lines Support Faster

Looking to {connect with|reach|speak to} **Delta Air Lines** regarding seat upgrades, name corrections, or flight status? Use the {official|verified} self-service channels below before calling.

## Self-Service on delta.com
- **Manage Booking**: Update passenger contact info, select seats, or add checked bags on **delta.com**.
- **Flight Status**: Track live **DL** departure and arrival gates in real time.
- **Special Assistance**: Request wheelchair support or dietary meals at least 48 hours before departure.

## Before You Contact Delta
1. Have your **6-character PNR / confirmation code** ready.
2. Note your **Delta** flight number (e.g., **DL** 104) and travel date.
3. Use in-app messaging on **delta.com** for faster queue times during peak weather disruptions.`,
  },
];

export const UI_COPY: Record<
  AppLanguage,
  {
    brand: string;
    navEditor: string;
    navDirectory: string;
    navTemplates: string;
    navResults: string;
    primaryCta: string;
    heroSubtitle: string;
    step1Title: string;
    step1Hint: string;
    step2Title: string;
    step2Hint: string;
    step3Title: string;
    step3Hint: string;
    step4Title: string;
    step4Hint: string;
    generateBtn: string;
    loadAirlines: string;
    loadOtas: string;
    addSingle: string;
    addBulk: string;
    clearDraft: string;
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
  }
> = {
  en: {
    brand: 'Airlines Content Replacer',
    navEditor: 'Editor',
    navDirectory: 'Airlines & OTAs',
    navTemplates: 'Templates',
    navResults: 'Results',
    primaryCta: 'Generate Versions',
    heroSubtitle:
      'Replace airline names, IATA codes, domains, and spintax variations across bulk content with live diff preview and batch PDF/ZIP export.',
    step1Title: 'Content & Smart Replacement Rules',
    step1Hint: 'Write or paste formatted content, configure source terms, and insert spintax or tokens.',
    step2Title: 'Target Airlines & OTAs',
    step2Hint: 'Manage your target carriers with auto-mapped short names, IATA codes, and domains.',
    step3Title: 'Emoji & Symbol Handling',
    step3Hint: 'Preserve, remap specific emojis, or strip them cleanly without touching currency or arrows.',
    step4Title: 'PDF Styling & Export Settings',
    step4Hint: 'Choose paper size, PDF layout template, header/footer options, and file naming.',
    generateBtn: 'Generate All Versions',
    loadAirlines: 'Load 50 Airlines',
    loadOtas: 'Load 20 OTAs',
    addSingle: 'Add Target',
    addBulk: 'Add All',
    clearDraft: 'Reset',
    resultsTitle: 'Generated Versions',
    resultsHint: 'Inspect highlighted replacements, edit individual versions, copy rich text, or export PDF/ZIP.',
    copyAllPlain: 'Copy All (Text)',
    copyAllRich: 'Copy All (Docs/HTML)',
    downloadCombinedPdf: 'Combined PDF',
    downloadZipPdfs: 'All PDFs (ZIP)',
    exportCsv: 'CSV',
    exportJson: 'JSON',
    exportMdZip: 'Markdown (ZIP)',
    noResultsTitle: 'No versions generated yet',
    noResultsDesc: 'Add your source content and select at least one airline or OTA, then click Generate All Versions.',
  },
  hi: {
    brand: 'Airlines Content Replacer',
    navEditor: 'Editor',
    navDirectory: 'Airlines List',
    navTemplates: 'Templates',
    navResults: 'Results',
    primaryCta: 'Versions Banao',
    heroSubtitle:
      'Airline naam, IATA code, domain aur spintax variations ek click me replace karo — live diff preview aur batch PDF/ZIP ke saath.',
    step1Title: 'Content aur Smart Replacement Rules',
    step1Hint: 'Content paste karo, source airline/code/domain set karo aur spintax ya tokens use karo.',
    step2Title: 'Airlines / OTA Target List',
    step2Hint: 'Airlines add karo — short name, IATA code aur website domain apne aap map honge.',
    step3Title: 'Emoji Replace & Cleanup',
    step3Hint: 'Emojis ko waise hi rakho, pair badlo, ya hatao — normal symbols (© ™ → ✓) safe rahenge.',
    step4Title: 'PDF Design aur Export Settings',
    step4Hint: 'Paper size, template style, page numbers aur file name choose karo.',
    generateBtn: 'Saare Versions Generate Karo',
    loadAirlines: '50 Popular Airlines',
    loadOtas: '20 OTAs Load Karo',
    addSingle: 'Add Karo',
    addBulk: 'Sab Add Karo',
    clearDraft: 'Reset',
    resultsTitle: 'Generated Results',
    resultsHint: 'Replaced words highlight dekho, kisi bhi card ko edit karo, Rich Text copy ya ZIP export karo.',
    copyAllPlain: 'Saare Copy (Text)',
    copyAllRich: 'Copy (Docs/HTML)',
    downloadCombinedPdf: 'Combined PDF',
    downloadZipPdfs: 'Saare PDFs (ZIP)',
    exportCsv: 'CSV',
    exportJson: 'JSON',
    exportMdZip: 'Markdown (ZIP)',
    noResultsTitle: 'Abhi koi result generate nahi hua',
    noResultsDesc: 'Editor me content aur source airline daalo, list me targets select karo, phir Generate dabao.',
  },
};
