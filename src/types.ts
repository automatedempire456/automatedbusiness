export type PhraseCategory =
  | "bellezza_sofferenza"
  | "distacco_arrogante"
  | "overthinking"
  | "relazioni_tossiche"
  | "umorismo_nero";

export type TeeColorId = "white" | "black" | "cream" | "heather";

export type FontStyleId =
  | "serif_italic"
  | "condensed_bold"
  | "typewriter_mono"
  | "grotesque_raw"
  | "garamond_soft";

export type InkStyle = "ink" | "crimson";

export interface PhraseItem {
  id: string;
  indexNumber: number;
  text: string;
  shirtText: string;
  category: PhraseCategory;
  language: "en" | "it";
  isTopPick: boolean;
  topRank?: number;
  fontId: FontStyleId;
  fontStyleNote: string;
  recommendedTee: TeeColorId;
  inkStyle: InkStyle;
  caption: string;
  hashtags: string[];
  hook?: string;
  langNote?: string;
  aiMockupPrompt?: string;
  generatedImage?: string;
  generatedImageNote?: string;
  viralHook?: string;
  viralWhy?: string;
  bestTime?: string;
  ctaComment?: string;
  audioVibe?: string;
  isCustom?: boolean;
}

export type StoreSize = "S" | "M" | "L" | "XL" | "XXL";

export interface StoreProduct {
  id: string;
  slug: string;
  title: string;
  phrase: string;
  shirtText: string;
  color: "black" | "white";
  colorLabel: string;
  priceEur: number;
  compareAtEur?: number;
  image: string;
  collection: "bestsellers";
  tag?: string;
  gsm: string;
  fit: string;
  description: string;
  viralHook: string;
  viralWhy: string;
  caption: string;
  hashtags: string[];
  bestTime: string;
  ctaComment: string;
  audioVibe: string;
}

export interface CartItem {
  productId: string;
  size: StoreSize;
  quantity: number;
}

export interface DemoOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: "carta" | "apple_pay" | "contrassegno";
  items: {
    productId: string;
    title: string;
    colorLabel: string;
    size: StoreSize;
    quantity: number;
    unitPriceEur: number;
  }[];
  subtotalEur: number;
  discountEur: number;
  shippingEur: number;
  totalEur: number;
}

export interface ContentDay {
  day: number;
  phase: "Warm-up" | "Test Virali" | "Conversione";
  platform: "TikTok + Reel" | "Carosello IG" | "TikTok" | "Stories + Reel";
  format: string;
  subject: string;
  hookOnScreen: string;
  visualDirection: string;
  audioVibe: string;
  bestTime: string;
  cta: string;
}

export interface BioOption {
  id: string;
  label: string;
  bioLines: string[];
  note: string;
}

export interface LinkTreeItem {
  id: string;
  title: string;
  subtitle: string;
  urlPlaceholder: string;
  priority: string;
}

export interface SetupStep {
  id: string;
  title: string;
  platform: "Printify" | "Gelato" | "Entrambe" | "Store";
  duration: string;
  summary: string;
  details: string[];
}

export interface TeeGarmentSpec {
  id: string;
  name: string;
  weight: string;
  fit: string;
  provider: string;
  baseCostEur: number;
  shippingItEur: number;
  suggestedPriceEur: number;
  why: string;
}

export interface AutopilotPost {
  id: string;
  dayLabel: string;
  phrase: string;
  shirtText: string;
  teeColor: "white" | "black";
  fontId: "garamond_soft" | "serif_italic";
  caption: string;
  aiMockupPrompt: string;
  bestTime: string;
  hashtags: string[];
  generatedImage?: string;
  generatedImageNote?: string;
  published?: boolean;
}

export interface AutomationGuideBlock {
  id: string;
  title: string;
  tools: string;
  steps: string[];
}

export interface GrowthRoutineItem {
  id: string;
  cadence: "Ogni giorno" | "Ogni settimana";
  task: string;
  target: string;
}
