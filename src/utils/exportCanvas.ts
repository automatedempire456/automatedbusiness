import { FONT_STYLES, TEE_TEMPLATES } from "../data/brandData";
import type { FontStyleId, InkStyle, TeeColorId } from "../types";

export interface PrintSpec {
  lines: string[];
  fontFamily: string;
  fontWeight: number;
  fontStyle: "normal" | "italic";
  align: "center" | "left";
  /** Horizontal condense ratio (e.g. 0.85 for tall narrow serif seen in photos) */
  scaleX: number;
  /** Tight leading multiplier relative to each line's fontSize */
  lineHeight: number;
  /** Exact ink color matching the generated tee photo */
  inkHex: string;
  /** Tracking in em units */
  letterSpacingEm?: number;
  /** Scales each line so all lines form a flush-width rectangle block */
  matchLineWidths?: boolean;
  /** Exact width occupation (0.75–0.92) relative to a 3600px (12") POD back print zone */
  artboardWidthRatio: number;
  /** Exact top offset (0.14–0.28) placing ink right across shoulder blades in a 3600×4800 artboard */
  artboardTopRatio: number;
  /** Background preview tint for WYSIWYG preview card */
  previewBg: string;
  /** Optional physical sizing note shown under preview */
  physicalGuide?: string;
}

/**
 * Exact 1:1 print specifications measured from each cold.fax candid photo.
 * On a standard 12"×16" (3600×4800px @ 300 DPI) POD back-print artboard,
 * artboardWidthRatio and artboardTopRatio place the lettering right across
 * the shoulder blades at the exact visual proportion seen in the photos.
 */
export const PRODUCT_PRINT_SPECS: Record<string, PrintSpec> = {
  "prod-df-podcast": {
    lines: ["at first i’m shy,", "then i’m a podcast."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.96,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.9,
    artboardTopRatio: 0.19,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~28 cm · 2 righe bold nere su bianco",
  },
  "prod-df-pretty": {
    lines: ["are you ok?", "no, but i’m pretty."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.96,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.9,
    artboardTopRatio: 0.19,
    previewBg: "#17181A",
    physicalGuide: "Larghezza ~28 cm · 2 righe bold crema su nero",
  },
  "prod-df-ceo-ghosting": {
    lines: ["CEO of", "ghosting people", "when my", "mental health", "is messed up."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.95,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.14,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~27 cm · 5 righe bold nere su bianco",
  },
  "prod-df-ceo-fine": {
    lines: ["CEO of", "saying i’m fine", "then ruining my", "own evening."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.95,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.15,
    previewBg: "#17181A",
    physicalGuide: "Larghezza ~27 cm · 4 righe bold crema su nero",
  },
  "prod-df-hungry": {
    lines: ["are you mad?", "no, i’m just", "hungry and tired."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.96,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~27 cm · 3 righe bold nere su bianco",
  },
  "prod-df-overshare": {
    lines: ["at first i’m quiet,", "then i overshare", "for 3 hours."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.96,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#17181A",
    physicalGuide: "Larghezza ~27 cm · 3 righe bold crema su nero",
  },
  "prod-bs-flirting": {
    lines: ["I’M NOT FLIRTING", "I’M JUST HOT", "AND FRIENDLY."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.78,
    lineHeight: 0.96,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.9,
    artboardTopRatio: 0.16,
    previewBg: "#1A1B1D",
    physicalGuide: "Larghezza ~27 cm · all-caps condensed crema su nero",
  },
  "prod-bs-therapist": {
    lines: ["someone’s therapist", "definitely knows", "my full name."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.98,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~27 cm · 3 righe bold nere su bianco",
  },
  "prod-bs-party": {
    lines: ["don’t party with me", "if you have plans", "tomorrow."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.8,
    lineHeight: 0.98,
    inkHex: "#EDE9DC",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#27292A",
    physicalGuide: "Larghezza ~27 cm · 3 righe condensed crema su charcoal",
  },
  "prod-bs-wrong": {
    lines: ["i may be wrong,", "but it’s highly", "unlikely."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.85,
    lineHeight: 0.98,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.16,
    previewBg: "#F4F2EC",
    physicalGuide: "Larghezza ~26 cm · 3 righe bold centrate su bianco",
  },
  "prod-bs-trusts-me": {
    lines: ["she trusts me.", "big mistake."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.94,
    inkHex: "#EDE6D4",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.19,
    previewBg: "#161718",
    physicalGuide: "Larghezza ~27 cm · 2 righe grandi su nero",
  },
  "prod-bs-too-much": {
    lines: ["if i’m too much,", "go find less."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.86,
    lineHeight: 0.96,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.2,
    previewBg: "#F2EFE8",
    physicalGuide: "Larghezza ~26 cm · 2 righe piene nere su panna",
  },
  "prod-bs-fall-in-love": {
    lines: ["don’t fall", "in love", "with me."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.85,
    lineHeight: 0.96,
    inkHex: "#ECE7D5",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.84,
    artboardTopRatio: 0.16,
    previewBg: "#18191B",
    physicalGuide: "Larghezza ~26 cm · 3 righe bold crema su nero",
  },
  "prod-bs-sorry-late": {
    lines: ["SORRY", "I’M LATE,", "I DIDN’T WANT", "TO COME."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.8,
    lineHeight: 0.95,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.15,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~27 cm · 4 righe all-caps nere su bianco",
  },
  "prod-bs-bad-decisions": {
    lines: ["ask me about", "my bad", "decisions."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.96,
    inkHex: "#ECE5D2",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.16,
    previewBg: "#252728",
    physicalGuide: "Larghezza ~26 cm · 3 righe bold crema su charcoal",
  },
  "prod-bs-buy-drink": {
    lines: ["if you’re reading", "this, buy me", "a drink."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.97,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#F1ECE2",
    physicalGuide: "Larghezza ~27 cm · 3 righe bold nere su panna",
  },
  "prod-bs-escalate": {
    lines: ["i don’t drink,", "i escalate."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.95,
    inkHex: "#ECE5D2",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.19,
    previewBg: "#17181A",
    physicalGuide: "Larghezza ~27 cm · 2 righe bold crema su nero",
  },
  "prod-bs-judge-me": {
    lines: ["too lazy to", "explain myself,", "just judge me."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.97,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.16,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~26 cm · 3 righe bold nere su bianco",
  },
  "prod-bs-explaining": {
    lines: ["i’m not arguing,", "i’m explaining", "why i’m right."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.8,
    lineHeight: 0.97,
    inkHex: "#ECE5D2",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#252728",
    physicalGuide: "Larghezza ~27 cm · 3 righe condensed crema su charcoal",
  },
  "prod-bs-italian": {
    lines: ["everything i love", "is expensive, illegal,", "or italian."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.78,
    lineHeight: 0.98,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.9,
    artboardTopRatio: 0.16,
    previewBg: "#F1ECE2",
    physicalGuide: "Larghezza ~27 cm · 3 righe condensed nere su panna",
  },
  "prod-bs-miss-you": {
    lines: ["I DON’T", "MISS YOU."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.78,
    lineHeight: 0.92,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.9,
    artboardTopRatio: 0.19,
    previewBg: "#151618",
    physicalGuide: "Larghezza ~28 cm · 2 righe giganti all-caps crema su nero",
  },
  "prod-bs-stay-if": {
    lines: ["I’LL STAY", "IF YOU ASK."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.94,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.19,
    previewBg: "#F1ECE2",
    physicalGuide: "Larghezza ~27 cm · 2 righe all-caps nere su panna",
  },
  "prod-bs-staring": {
    lines: ["KEEP STARING,", "MAYBE YOU’LL GROW", "A PERSONALITY."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.76,
    lineHeight: 0.95,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.9,
    artboardTopRatio: 0.16,
    previewBg: "#17181A",
    physicalGuide: "Larghezza ~28 cm · 3 righe all-caps condensed crema su nero",
  },
  "prod-bs-2pm": {
    lines: ["please stop", "talking to me", "before 2 pm."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.97,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.16,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~26 cm · 3 righe bold nere su bianco",
  },
  "prod-bs-wrong-decisions": {
    lines: ["wrong", "decisions,", "great stories."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.96,
    inkHex: "#ECE5D2",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.16,
    previewBg: "#252728",
    physicalGuide: "Larghezza ~26 cm · 3 righe bold crema su charcoal",
  },
  "prod-bs-ignore-price": {
    lines: ["ignore the", "price tag,", "i needed this."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.97,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.16,
    previewBg: "#F1ECE2",
    physicalGuide: "Larghezza ~26 cm · 3 righe bold nere su panna",
  },
  "prod-ar-vitamin-c": {
    lines: ["i need vitamin C", "(cash)"],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.96,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.19,
    previewBg: "#18191B",
    physicalGuide: "Larghezza ~27 cm · 2 righe bold crema su nero",
  },
  "prod-ar-pattern": {
    lines: ["i don’t have a", "type. i have a", "pattern."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "italic",
    align: "center",
    scaleX: 0.86,
    lineHeight: 0.97,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.16,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~26 cm · 3 righe italic nere su bianco",
  },
  "prod-ar-unavailable": {
    lines: ["EMOTIONALLY", "UNAVAILABLE", "FINANCIALLY WORSE."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.78,
    lineHeight: 0.96,
    inkHex: "#ECE5D2",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.9,
    artboardTopRatio: 0.16,
    previewBg: "#252728",
    physicalGuide: "Larghezza ~28 cm · 3 righe all-caps crema su charcoal",
  },
  "prod-ar-allergic": {
    lines: ["i’m allergic to", "small talk and", "being broke."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.97,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#F1ECE2",
    physicalGuide: "Larghezza ~27 cm · 3 righe bold nere su panna",
  },
  "prod-ar-peaked": {
    lines: ["i peaked in", "my own head."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "italic",
    align: "center",
    scaleX: 0.86,
    lineHeight: 0.95,
    inkHex: "#ECE5D2",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.19,
    previewBg: "#17181A",
    physicalGuide: "Larghezza ~27 cm · 2 righe italic crema su nero",
  },
  "prod-ar-deposits": {
    lines: ["currently", "accepting", "deposits."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.96,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~27 cm · 3 righe grandi nere su bianco",
  },
  "prod-ar-polite": {
    lines: ["i only regret", "the people i was", "polite to."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.97,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#222426",
    physicalGuide: "Larghezza ~27 cm · 3 righe bold crema su charcoal",
  },
  "prod-ar-perceived": {
    lines: ["nothing personal,", "i just don’t like", "being perceived", "today."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.96,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.15,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~27 cm · 4 righe bold nere su bianco",
  },
  "prod-ar-flaw": {
    lines: ["MY BIGGEST", "FLAW IS HOW", "RIGHT I END", "UP BEING"],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "italic",
    align: "center",
    scaleX: 0.8,
    lineHeight: 0.95,
    inkHex: "#ECE5D2",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.15,
    previewBg: "#252728",
    physicalGuide: "Larghezza ~27 cm · 4 righe italic all-caps crema su charcoal",
  },
  "prod-ar-convince": {
    lines: ["i’m not hard", "to get, i’m hard", "to convince."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.82,
    lineHeight: 0.97,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#F1ECE2",
    physicalGuide: "Larghezza ~27 cm · 3 righe bold nere su panna",
  },
  "prod-ar-unedited": {
    lines: ["EVERYBODY ASKS", "HOW I’M DOING,", "NOBODY WANTS THE", "UNEDITED ANSWER."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.76,
    lineHeight: 0.95,
    inkHex: "#EFECE0",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.9,
    artboardTopRatio: 0.15,
    previewBg: "#18191B",
    physicalGuide: "Larghezza ~28 cm · 4 righe all-caps crema su nero",
  },
  "prod-ar-lighting": {
    lines: ["i’m running on", "quiet panic and", "decent lighting."],
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "italic",
    align: "center",
    scaleX: 0.84,
    lineHeight: 0.97,
    inkHex: "#141413",
    letterSpacingEm: -0.02,
    artboardWidthRatio: 0.88,
    artboardTopRatio: 0.16,
    previewBg: "#F3F2EE",
    physicalGuide: "Larghezza ~27 cm · 3 righe italic nere su bianco",
  },
};

export interface ExportOptions {
  shirtText: string;
  teeColor: TeeColorId;
  fontId: FontStyleId;
  inkStyle: InkStyle;
  scale?: number;
  offsetY?: number;
  align?: "left" | "center";
  filenameBase?: string;
}

export type PrintCanvasMode = "artboard" | "tight";

function sanitizeFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 44) || "coldfax-design"
  );
}

/**
 * Ensures the exact Google Font weight & style are fully loaded before calling
 * Canvas measureText() or toBlob(). Prevents browser fallback to Times/Arial.
 */
async function ensurePrintFontsLoaded(spec: PrintSpec): Promise<void> {
  try {
    if (document.fonts?.load) {
      await Promise.all([
        document.fonts.load(`${spec.fontStyle} ${spec.fontWeight} 120px "PT Serif"`),
        document.fonts.load(`${spec.fontStyle} ${spec.fontWeight} 120px "Playfair Display"`),
      ]);
    }
    await document.fonts?.ready;
  } catch {
    // Proceed cleanly even if FontFace API isn't supported
  }
}

function measureTrackedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacingPx: number
): number {
  if (!letterSpacingPx) {
    return ctx.measureText(text).width;
  }
  let width = 0;
  for (let i = 0; i < text.length; i++) {
    width += ctx.measureText(text[i]).width;
    if (i < text.length - 1) width += letterSpacingPx;
  }
  return width;
}

function drawTrackedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: "left" | "center",
  letterSpacingPx: number
): void {
  if (!letterSpacingPx) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const totalWidth = measureTrackedLine(ctx, text, letterSpacingPx);
  let cursorX = align === "center" ? x - totalWidth / 2 : x;
  ctx.textAlign = "left";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacingPx;
  }
}

/**
 * Shared pixel-accurate renderer used by BOTH the live preview canvas in
 * Upload Fourthwall AND the downloaded PNG print file.
 *
 * - mode = "artboard" (DEFAULT): exact 3:4 vertical POD canvas (3600×4800px,
 *   12"×16" @ 300 DPI) with lettering pre-positioned across the shoulder blades
 *   at the exact width & height matching the photo. Upload to Fourthwall,
 *   Gelato, or Printify and click "Fit / Fill" — lands identically every time.
 * - mode = "tight": tightly cropped bounding box around ink only, if placing
 *   manually inside Canva or another editor.
 */
export function renderPrintSpecToCanvas(
  canvas: HTMLCanvasElement,
  spec: PrintSpec,
  targetWidth = 3600,
  mode: PrintCanvasMode = "artboard"
): void {
  const tempCanvas = document.createElement("canvas");
  const tctx = tempCanvas.getContext("2d");
  if (!tctx) return;

  const isArtboard = mode === "artboard";
  const targetHeightIfArtboard = Math.round(targetWidth * (4 / 3)); // 3:4 (12"×16")

  const blockWidthPx = isArtboard
    ? Math.round(targetWidth * spec.artboardWidthRatio)
    : Math.round(targetWidth * 0.92);

  const sideMargin = Math.round((targetWidth - blockWidthPx) / 2);
  const targetScaledWidth = blockWidthPx / spec.scaleX;

  const refFontSize = 200;
  const refSpacing = refFontSize * (spec.letterSpacingEm ?? 0);
  tctx.font = `${spec.fontStyle} ${spec.fontWeight} ${refFontSize}px ${spec.fontFamily}`;

  // Calculate exact per-line font sizes
  const lineSizes: number[] = [];
  if (spec.matchLineWidths) {
    for (const line of spec.lines) {
      const measured = Math.max(1, measureTrackedLine(tctx, line, refSpacing));
      const size = Math.round(refFontSize * (targetScaledWidth / measured));
      lineSizes.push(Math.min(size, Math.round(targetWidth * 0.24)));
    }
  } else {
    let maxMeasured = 1;
    for (const line of spec.lines) {
      const m = measureTrackedLine(tctx, line, refSpacing);
      if (m > maxMeasured) maxMeasured = m;
    }
    const uniformSize = Math.round(
      refFontSize * (targetScaledWidth / maxMeasured)
    );
    const capped = Math.min(uniformSize, Math.round(targetWidth * 0.24));
    for (let i = 0; i < spec.lines.length; i++) {
      lineSizes.push(capped);
    }
  }

  const lineHeights = lineSizes.map((s) => s * spec.lineHeight);
  const contentHeight = lineHeights.reduce((sum, h) => sum + h, 0);
  const descentExtra = Math.round(
    (lineSizes[lineSizes.length - 1] ?? 120) * 0.24
  );

  const finalHeight = isArtboard
    ? targetHeightIfArtboard
    : Math.round(contentHeight + descentExtra + sideMargin * 2);

  const startY = isArtboard
    ? Math.round(targetHeightIfArtboard * spec.artboardTopRatio)
    : sideMargin;

  canvas.width = targetWidth;
  canvas.height = finalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, targetWidth, finalHeight);
  ctx.save();
  ctx.fillStyle = spec.inkHex;
  ctx.textBaseline = "top";

  const anchorX = spec.align === "center" ? targetWidth / 2 : sideMargin;
  ctx.translate(anchorX, 0);
  ctx.scale(spec.scaleX, 1);

  let yCursor = startY;
  spec.lines.forEach((line, idx) => {
    const fSize = lineSizes[idx];
    const spacing = fSize * (spec.letterSpacingEm ?? 0);
    ctx.font = `${spec.fontStyle} ${spec.fontWeight} ${fSize}px ${spec.fontFamily}`;
    drawTrackedLine(ctx, line, 0, yCursor, spec.align, spacing);
    yCursor += lineHeights[idx];
  });

  ctx.restore();
}

/**
 * Downloads the exact 1:1 faithful 3600×4800px (or tight) transparent print PNG.
 */
export async function downloadProductPrintPng(
  productId: string,
  fallbackSpec: PrintSpec,
  filenameBase: string,
  mode: PrintCanvasMode = "artboard"
): Promise<void> {
  const spec = PRODUCT_PRINT_SPECS[productId] ?? fallbackSpec;
  await ensurePrintFontsLoaded(spec);

  const canvas = document.createElement("canvas");
  renderPrintSpecToCanvas(canvas, spec, 3600, mode);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Esportazione PNG fallita"))),
      "image/png"
    );
  });

  const suffix = mode === "artboard" ? "pod-3600x4800" : "tight-3600w";
  const dlUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = dlUrl;
  a.download = `${sanitizeFilename(filenameBase)}-${suffix}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
}

/**
 * Auto-fitted transparent PNG export for arbitrary custom phrases in MockupDrawer.
 */
export async function downloadTransparentPrintPng(
  opts: ExportOptions
): Promise<void> {
  const font = FONT_STYLES[opts.fontId];
  const tee = TEE_TEMPLATES[opts.teeColor];

  const lines = opts.shirtText
    .split("\n")
    .map((line) =>
      font.textTransform === "uppercase" ? line.toUpperCase() : line
    )
    .filter((l) => l.trim().length > 0);

  const inkHex =
    opts.inkStyle === "crimson"
      ? tee.isDark
        ? "#E65858"
        : "#991B1B"
      : tee.isDark
      ? "#EFECE4"
      : "#141413";

  const isSerif =
    opts.fontId === "garamond_soft" || opts.fontId === "serif_italic";
  const spec: PrintSpec = {
    lines: lines.length > 0 ? lines : [opts.shirtText],
    fontFamily: isSerif
      ? '"PT Serif", "Times New Roman", Georgia, serif'
      : font.cssFamily,
    fontWeight: isSerif ? 700 : font.fontWeight,
    fontStyle: font.fontStyle,
    align: opts.align ?? "center",
    scaleX: isSerif ? 0.88 : 1,
    lineHeight: isSerif ? 0.96 : font.lineHeight,
    inkHex,
    letterSpacingEm: isSerif ? -0.015 : 0,
    artboardWidthRatio: Math.min(0.92, Math.max(0.68, 0.86 * (opts.scale ?? 1))),
    artboardTopRatio: Math.min(0.4, Math.max(0.1, 0.18 + (opts.offsetY ?? 0) / 100)),
    previewBg: tee.isDark ? "#1E1F21" : "#F3F2EE",
  };

  await ensurePrintFontsLoaded(spec);
  const canvas = document.createElement("canvas");
  renderPrintSpecToCanvas(canvas, spec, 3600, "artboard");

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Esportazione PNG fallita"))),
      "image/png"
    );
  });

  const dlUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = dlUrl;
  a.download = `${sanitizeFilename(opts.filenameBase || opts.shirtText)}-pod-3600x4800.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
}

export async function downloadMockupPreviewPng(
  opts: ExportOptions
): Promise<void> {
  const tee = TEE_TEMPLATES[opts.teeColor];
  const font = FONT_STYLES[opts.fontId];
  const scale = opts.scale ?? 1;
  const offsetY = opts.offsetY ?? 0;
  const align = opts.align ?? "center";

  await document.fonts.ready;

  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Immagine base non disponibile"));
    img.src = tee.image;
  });

  const width = 1080;
  const height = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const imgRatio = img.width / img.height;
  const targetRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);

  const boxCenterX = (tee.printBox.leftPercent / 100) * width;
  const boxTopY = ((tee.printBox.topPercent + offsetY) / 100) * height;
  const boxWidth = (tee.printBox.widthPercent / 100) * width;
  const computedFontSize = Math.round(
    (tee.baseFontSizePx / 320) * width * scale
  );

  ctx.save();
  ctx.globalCompositeOperation = tee.isDark ? "screen" : "multiply";
  if (opts.inkStyle === "crimson") {
    ctx.fillStyle = tee.isDark
      ? "rgba(230, 88, 88, 0.94)"
      : "rgba(153, 27, 27, 0.92)";
    if (tee.isDark) ctx.globalCompositeOperation = "source-over";
  } else {
    ctx.fillStyle = tee.isDark
      ? "rgba(242, 241, 236, 0.92)"
      : "rgba(20, 20, 19, 0.9)";
  }

  ctx.font = `${font.fontStyle} ${font.fontWeight} ${computedFontSize}px ${font.cssFamily}`;
  ctx.textBaseline = "top";
  ctx.textAlign = align;

  const lines = opts.shirtText
    .split("\n")
    .map((line) =>
      font.textTransform === "uppercase" ? line.toUpperCase() : line
    );

  const lineHeight = computedFontSize * font.lineHeight;
  const x = align === "center" ? boxCenterX : boxCenterX - boxWidth / 2;

  lines.forEach((line, idx) => {
    ctx.fillText(line, x, boxTopY + idx * lineHeight, boxWidth * 1.15);
  });
  ctx.restore();

  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${sanitizeFilename(opts.filenameBase || opts.shirtText)}-mockup-3x4.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Fetches an image, decodes it, and re-encodes it through an HTML5 Canvas into
 * a fresh, standard sRGB baseline JPG or lossless PNG Blob.
 */
export async function downloadVerifiedImage(
  src: string,
  filenameBase: string,
  format: "jpeg" | "png" = "png"
): Promise<void> {
  const response = await fetch(src, { credentials: "same-origin" });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.startsWith("image/")) {
    throw new Error(`Tipo file non valido: ${contentType || "sconosciuto"}`);
  }

  const rawBlob = await response.blob();
  const objectUrl = URL.createObjectURL(rawBlob);

  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () =>
        reject(new Error("Impossibile decodificare l’immagine"));
      img.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas non disponibile");

    if (format === "jpeg") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const mime = format === "png" ? "image/png" : "image/jpeg";
    const ext = format === "png" ? "png" : "jpg";
    const outputBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Esportazione blob fallita"))),
        mime,
        format === "jpeg" ? 0.94 : undefined
      );
    });

    const dlUrl = URL.createObjectURL(outputBlob);
    const a = document.createElement("a");
    a.href = dlUrl;
    a.download = `${sanitizeFilename(filenameBase)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
