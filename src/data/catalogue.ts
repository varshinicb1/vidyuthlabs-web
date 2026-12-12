/**
 * Sensor catalogue.
 *
 * One reader, a sensor strip for each test. Copy here says only what the test
 * definitions support: every test is in development, each is a screen (alerts
 * and unclear results go to a laboratory), and times are design estimates
 * from the definitions, not measurements. Mercury and arsenic in water are
 * research use only.
 */

export interface SpeItem {
  id: string;
  /** anchor slug */
  slug: string;
  /** short catalogue code shown on the chip */
  code: string;
  /** h3 title */
  title: string;
  /** one-line positioning */
  tagline: string;
  /** what it measures */
  analytes: string;
  /** techniques badge */
  techniques: string;
  /** crawlable, keyword-rich paragraph */
  description: string;
  /** three concrete uses */
  whyBuy: string[];
  /** who it's for */
  forWho: string;
  /** working-electrode coating colour for the 3D model */
  coating: string;
  /** UI accent (tailwind-friendly rgb) */
  accent: string;
}

export const CATALOGUE: SpeItem[] = [
  {
    id: 'water',
    slug: 'water-heavy-metals',
    code: 'HM-W1',
    title: 'Water & Heavy Metals',
    tagline: 'In development: on-site screening of drinking water for lead and cadmium.',
    analytes: 'Lead · Cadmium · research use only: Mercury, Arsenic',
    techniques: 'Anodic Stripping Voltammetry',
    description:
      'Designed to screen drinking water for lead and cadmium against the BIS IS 10500 limits, in about 25 minutes per test once the sample is acidified. A result above the limit, or too close to call, goes to a laboratory. Separate quick checks cover dissolved salts, free chlorine and pH. Mercury and arsenic are research use only.',
    whyBuy: [
      'Screen wells, taps and treatment lines where the water is.',
      'A result against the limit, shown with its uncertainty.',
      'The app guides every step, from sample to result.',
    ],
    forWho: 'Water utilities · NGOs · environmental agencies · field researchers',
    coating: '#2aa9ff',
    accent: '42,169,255',
  },
  {
    id: 'food',
    slug: 'food-heavy-metals',
    code: 'HM-F1',
    title: 'Food Safety — Heavy Metals',
    tagline: 'In development: a lead screen for turmeric and chilli powder.',
    analytes: 'Lead',
    techniques: 'Anodic Stripping Voltammetry',
    description:
      'Designed to flag turmeric and chilli powder with lead above the FSSAI limit of 10 mg/kg, in about 32 minutes per sample. It is a screen, not a compliance test: an alert goes to a laboratory, and export limits need a laboratory test. Added colour is not tested.',
    whyBuy: [
      'Screen lots at intake, before they move on.',
      'Choose which samples to send to the laboratory first.',
      'Portable enough for markets, warehouses and processing units.',
    ],
    forWho: 'Spice traders · brands · exporters · QC teams',
    coating: '#ffb020',
    accent: '255,176,32',
  },
  {
    id: 'seafood',
    slug: 'seafood-formalin',
    code: 'FM-S1',
    title: 'Seafood Freshness & Formalin',
    tagline: 'In development: screens for fish and seafood.',
    analytes: 'Lead · Cadmium · research: Mercury, Histamine, Formalin',
    techniques: 'Stripping Voltammetry',
    description:
      'Designed to screen fish, crustaceans and bivalves for lead and cadmium against the FSSAI limits, in about 75 minutes including an acid digestion done by trained staff. Mercury, histamine and formalin screens are at an earlier, research stage. Fish makes some formaldehyde naturally, so a formalin screen can only flag levels above the natural range. An alert means hold the lot and send a sample to a laboratory.',
    whyBuy: [
      'A number in place of a smell-and-look check.',
      'Know which lots to hold and send to a laboratory.',
      'Small enough for a mobile laboratory or a processing unit.',
    ],
    forWho: 'Food-safety laboratories · inspectors · exporters’ QC · researchers',
    coating: '#18c39a',
    accent: '24,195,154',
  },
  {
    id: 'soil',
    slug: 'soil-agriculture',
    code: 'AG-S1',
    title: 'Soil & Agriculture',
    tagline: 'In development: a lead screen for soil and compost.',
    analytes: 'Lead · Salinity',
    techniques: 'Stripping Voltammetry · Conductivity',
    description:
      'Designed to screen soil and compost for acid-extractable lead against a screening level, in about an hour per test, with a separate salinity check. It is a screen, not a certified total-lead result: an alert is confirmed in a laboratory before anyone acts on it. Nutrient tests are a later track.',
    whyBuy: [
      'Screen plots and compost lots where they are.',
      'Find the samples worth sending to a soil laboratory.',
      'Keep a record of every test in the app.',
    ],
    forWho: 'Agronomists · research farms · compost makers · soil labs',
    coating: '#9bd14b',
    accent: '155,209,75',
  },
  {
    id: 'research',
    slug: 'research-education',
    code: 'RX-01',
    title: 'Research & Education',
    tagline: 'A pocket potentiostat for teaching and method development. In development.',
    analytes: 'Your own electrodes and chemistries',
    techniques: 'CV · DPV · EIS',
    description:
      'Runs the standard voltammetry and impedance methods on a reader students and researchers can hold. For teaching electrochemistry hands-on and trying new sensor chemistries outside a shared benchtop instrument.',
    whyBuy: [
      'Hands-on electrochemistry without queuing for one benchtop instrument.',
      'Try new electrode chemistries at the bench or in the field.',
      'Export the raw data and analyse it your way.',
    ],
    forWho: 'Universities · sensor R&D teams · electrochemistry labs · educators',
    coating: '#b892ff',
    accent: '184,146,255',
  },
  {
    id: 'industrial',
    slug: 'industrial-process-qc',
    code: 'IX-01',
    title: 'Industrial & Process QC',
    tagline: 'Industrial applications: talk to us.',
    analytes: 'By application',
    techniques: 'Stripping Voltammetry · CV',
    description:
      'No industrial test is defined yet. If you have a process-water or effluent question that electrochemistry could answer, tell us and we will look at it with you.',
    whyBuy: [
      'Start from your own measurement question.',
      'One reader, a strip for each task.',
      'Screening only: compliance decisions stay with an accredited laboratory.',
    ],
    forWho: 'Manufacturing QC · electroplating · effluent treatment',
    coating: '#ff5c6c',
    accent: '255,92,108',
  },
];
