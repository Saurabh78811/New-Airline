import { AirlineEntry, AppLanguage } from '../types';

const makeId = (prefix: string, name: string) =>
  `${prefix}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

export const POPULAR_AIRLINES: Omit<AirlineEntry, 'selected'>[] = [
  { id: makeId('air', 'Delta Air Lines'), name: 'Delta Air Lines', shortName: 'Delta', iata: 'DL', domain: 'delta.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'American Airlines'), name: 'American Airlines', shortName: 'American', iata: 'AA', domain: 'aa.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'United Airlines'), name: 'United Airlines', shortName: 'United', iata: 'UA', domain: 'united.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'Southwest Airlines'), name: 'Southwest Airlines', shortName: 'Southwest', iata: 'WN', domain: 'southwest.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'JetBlue Airways'), name: 'JetBlue Airways', shortName: 'JetBlue', iata: 'B6', domain: 'jetblue.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'Alaska Airlines'), name: 'Alaska Airlines', shortName: 'Alaska', iata: 'AS', domain: 'alaskaair.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'Spirit Airlines'), name: 'Spirit Airlines', shortName: 'Spirit', iata: 'NK', domain: 'spirit.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'Frontier Airlines'), name: 'Frontier Airlines', shortName: 'Frontier', iata: 'F9', domain: 'flyfrontier.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'Hawaiian Airlines'), name: 'Hawaiian Airlines', shortName: 'Hawaiian', iata: 'HA', domain: 'hawaiianairlines.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'Air Canada'), name: 'Air Canada', shortName: 'Air Canada', iata: 'AC', domain: 'aircanada.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'WestJet'), name: 'WestJet', shortName: 'WestJet', iata: 'WS', domain: 'westjet.com', category: 'Airline', region: 'North America' },
  { id: makeId('air', 'British Airways'), name: 'British Airways', shortName: 'British Airways', iata: 'BA', domain: 'britishairways.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Virgin Atlantic'), name: 'Virgin Atlantic', shortName: 'Virgin Atlantic', iata: 'VS', domain: 'virginatlantic.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Lufthansa'), name: 'Lufthansa', shortName: 'Lufthansa', iata: 'LH', domain: 'lufthansa.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Air France'), name: 'Air France', shortName: 'Air France', iata: 'AF', domain: 'airfrance.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'KLM'), name: 'KLM Royal Dutch Airlines', shortName: 'KLM', iata: 'KL', domain: 'klm.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Iberia'), name: 'Iberia', shortName: 'Iberia', iata: 'IB', domain: 'iberia.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Swiss International Air Lines'), name: 'Swiss International Air Lines', shortName: 'SWISS', iata: 'LX', domain: 'swiss.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Austrian Airlines'), name: 'Austrian Airlines', shortName: 'Austrian', iata: 'OS', domain: 'austrian.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Turkish Airlines'), name: 'Turkish Airlines', shortName: 'Turkish Airlines', iata: 'TK', domain: 'turkishairlines.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Emirates'), name: 'Emirates', shortName: 'Emirates', iata: 'EK', domain: 'emirates.com', category: 'Airline', region: 'Middle East' },
  { id: makeId('air', 'Qatar Airways'), name: 'Qatar Airways', shortName: 'Qatar Airways', iata: 'QR', domain: 'qatarairways.com', category: 'Airline', region: 'Middle East' },
  { id: makeId('air', 'Etihad Airways'), name: 'Etihad Airways', shortName: 'Etihad', iata: 'EY', domain: 'etihad.com', category: 'Airline', region: 'Middle East' },
  { id: makeId('air', 'Saudia'), name: 'Saudia', shortName: 'Saudia', iata: 'SV', domain: 'saudia.com', category: 'Airline', region: 'Middle East' },
  { id: makeId('air', 'Air India'), name: 'Air India', shortName: 'Air India', iata: 'AI', domain: 'airindia.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'IndiGo'), name: 'IndiGo', shortName: 'IndiGo', iata: '6E', domain: 'goindigo.in', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'SpiceJet'), name: 'SpiceJet', shortName: 'SpiceJet', iata: 'SG', domain: 'spicejet.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Air India Express'), name: 'Air India Express', shortName: 'Air India Express', iata: 'IX', domain: 'airindiaexpress.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Akasa Air'), name: 'Akasa Air', shortName: 'Akasa', iata: 'QP', domain: 'akasaair.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Singapore Airlines'), name: 'Singapore Airlines', shortName: 'Singapore Airlines', iata: 'SQ', domain: 'singaporeair.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Cathay Pacific'), name: 'Cathay Pacific', shortName: 'Cathay Pacific', iata: 'CX', domain: 'cathaypacific.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Thai Airways'), name: 'Thai Airways', shortName: 'Thai Airways', iata: 'TG', domain: 'thaiairways.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Malaysia Airlines'), name: 'Malaysia Airlines', shortName: 'Malaysia Airlines', iata: 'MH', domain: 'malaysiaairlines.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Qantas'), name: 'Qantas', shortName: 'Qantas', iata: 'QF', domain: 'qantas.com', category: 'Airline', region: 'Oceania' },
  { id: makeId('air', 'Virgin Australia'), name: 'Virgin Australia', shortName: 'Virgin Australia', iata: 'VA', domain: 'virginaustralia.com', category: 'Airline', region: 'Oceania' },
  { id: makeId('air', 'Air New Zealand'), name: 'Air New Zealand', shortName: 'Air New Zealand', iata: 'NZ', domain: 'airnewzealand.com', category: 'Airline', region: 'Oceania' },
  { id: makeId('air', 'Japan Airlines'), name: 'Japan Airlines', shortName: 'JAL', iata: 'JL', domain: 'jal.co.jp', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'ANA'), name: 'All Nippon Airways', shortName: 'ANA', iata: 'NH', domain: 'ana.co.jp', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Korean Air'), name: 'Korean Air', shortName: 'Korean Air', iata: 'KE', domain: 'koreanair.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Asiana Airlines'), name: 'Asiana Airlines', shortName: 'Asiana', iata: 'OZ', domain: 'flyasiana.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'China Airlines'), name: 'China Airlines', shortName: 'China Airlines', iata: 'CI', domain: 'china-airlines.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'EVA Air'), name: 'EVA Air', shortName: 'EVA Air', iata: 'BR', domain: 'evaair.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Philippine Airlines'), name: 'Philippine Airlines', shortName: 'PAL', iata: 'PR', domain: 'philippineairlines.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Garuda Indonesia'), name: 'Garuda Indonesia', shortName: 'Garuda', iata: 'GA', domain: 'garuda-indonesia.com', category: 'Airline', region: 'Asia' },
  { id: makeId('air', 'Ryanair'), name: 'Ryanair', shortName: 'Ryanair', iata: 'FR', domain: 'ryanair.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'easyJet'), name: 'easyJet', shortName: 'easyJet', iata: 'U2', domain: 'easyjet.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Wizz Air'), name: 'Wizz Air', shortName: 'Wizz Air', iata: 'W6', domain: 'wizzair.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'Norwegian Air'), name: 'Norwegian Air Shuttle', shortName: 'Norwegian', iata: 'DY', domain: 'norwegian.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'SAS Scandinavian Airlines'), name: 'SAS Scandinavian Airlines', shortName: 'SAS', iata: 'SK', domain: 'flysas.com', category: 'Airline', region: 'Europe' },
  { id: makeId('air', 'LATAM Airlines'), name: 'LATAM Airlines', shortName: 'LATAM', iata: 'LA', domain: 'latamairlines.com', category: 'Airline', region: 'South America' },
];

export const POPULAR_OTAS: Omit<AirlineEntry, 'selected'>[] = [
  { id: makeId('ota', 'Expedia'), name: 'Expedia', shortName: 'Expedia', iata: 'OTA', domain: 'expedia.com', category: 'OTA', region: 'Global' },
  { id: makeId('ota', 'Booking.com'), name: 'Booking.com', shortName: 'Booking', iata: 'OTA', domain: 'booking.com', category: 'OTA', region: 'Global' },
  { id: makeId('ota', 'Priceline'), name: 'Priceline', shortName: 'Priceline', iata: 'OTA', domain: 'priceline.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'Orbitz'), name: 'Orbitz', shortName: 'Orbitz', iata: 'OTA', domain: 'orbitz.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'Travelocity'), name: 'Travelocity', shortName: 'Travelocity', iata: 'OTA', domain: 'travelocity.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'CheapOair'), name: 'CheapOair', shortName: 'CheapOair', iata: 'OTA', domain: 'cheapoair.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'OneTravel'), name: 'OneTravel', shortName: 'OneTravel', iata: 'OTA', domain: 'onetravel.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'Hotwire'), name: 'Hotwire', shortName: 'Hotwire', iata: 'OTA', domain: 'hotwire.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'Kayak'), name: 'Kayak', shortName: 'Kayak', iata: 'OTA', domain: 'kayak.com', category: 'OTA', region: 'Global' },
  { id: makeId('ota', 'Skyscanner'), name: 'Skyscanner', shortName: 'Skyscanner', iata: 'OTA', domain: 'skyscanner.net', category: 'OTA', region: 'Global' },
  { id: makeId('ota', 'Trip.com'), name: 'Trip.com', shortName: 'Trip.com', iata: 'OTA', domain: 'trip.com', category: 'OTA', region: 'Global' },
  { id: makeId('ota', 'Agoda'), name: 'Agoda', shortName: 'Agoda', iata: 'OTA', domain: 'agoda.com', category: 'OTA', region: 'Asia' },
  { id: makeId('ota', 'Hopper'), name: 'Hopper', shortName: 'Hopper', iata: 'OTA', domain: 'hopper.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'FlightHub'), name: 'FlightHub', shortName: 'FlightHub', iata: 'OTA', domain: 'flighthub.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'JustFly'), name: 'JustFly', shortName: 'JustFly', iata: 'OTA', domain: 'justfly.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'CheapTickets'), name: 'CheapTickets', shortName: 'CheapTickets', iata: 'OTA', domain: 'cheaptickets.com', category: 'OTA', region: 'North America' },
  { id: makeId('ota', 'MakeMyTrip'), name: 'MakeMyTrip', shortName: 'MMT', iata: 'OTA', domain: 'makemytrip.com', category: 'OTA', region: 'Asia' },
  { id: makeId('ota', 'Cleartrip'), name: 'Cleartrip', shortName: 'Cleartrip', iata: 'OTA', domain: 'cleartrip.com', category: 'OTA', region: 'Asia' },
  { id: makeId('ota', 'Yatra'), name: 'Yatra', shortName: 'Yatra', iata: 'OTA', domain: 'yatra.com', category: 'OTA', region: 'Asia' },
  { id: makeId('ota', 'ixigo'), name: 'ixigo', shortName: 'ixigo', iata: 'OTA', domain: 'ixigo.com', category: 'OTA', region: 'Asia' },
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
