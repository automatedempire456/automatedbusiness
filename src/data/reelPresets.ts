export type ReelTemplate =
  | "pure_static"
  | "slow_zoom"
  | "pan_reveal"
  | "split_hook"
  | "flash_cut";

export type ReelTextStyle = "tiktok_clean" | "editorial_serif";

export interface ReelPreset {
  id: string;
  label: string;
  shortTitle: string;
  badgeText: string;
  isLiveTee: boolean;
  images: string[];
  template: ReelTemplate;
  durationSec: number;
  hookText: string;
  subHookText?: string;
  textStyle: ReelTextStyle;
  captionEn: string;
  hashtagsEn: string[];
  audioSuggestion: string;
  postingNote: string;
  whyItWorks: string;
}

export const REEL_PRESETS: ReelPreset[] = [
  {
    id: "reel-01-flirting",
    label: "Reel #1",
    shortTitle: "hot and friendly.",
    badgeText: "€26 · Pure static",
    isLiveTee: true,
    images: ["/src/assets/images/bestseller_01_flirting_1797975043563.jpg"],
    template: "pure_static",
    durationSec: 5,
    hookText: "",
    textStyle: "tiktok_clean",
    captionEn: "not my fault you took it personally. link in bio.",
    hashtagsEn: ["#coldfax", "#backprinttee", "#heavyweighttee", "#streetwear", "#funnyshirt"],
    audioSuggestion: "Trending chill hip-hop / R&B audio",
    postingNote: "Day 1 · 19:30 CET (UK + US East)",
    whyItWorks: "Pure unaltered back-print photo loops seamlessly while viewers read the line.",
  },
  {
    id: "reel-02-therapist",
    label: "Reel #2",
    shortTitle: "someone’s therapist",
    badgeText: "€26 · Pure static",
    isLiveTee: true,
    images: ["/src/assets/images/bestseller_02_therapist_1797975043219.jpg"],
    template: "pure_static",
    durationSec: 5,
    hookText: "",
    textStyle: "tiktok_clean",
    captionEn: "and honestly i deserve credit. link in bio.",
    hashtagsEn: ["#coldfax", "#graphictshirt", "#relatable", "#minimalstreetwear", "#fitcheck"],
    audioSuggestion: "Dry comedic or chill indie audio",
    postingNote: "Day 2 · 20:00 CET (UK + US East)",
    whyItWorks: "Alternates white tee right after black for clean checkerboard grid.",
  },
  {
    id: "reel-03-party",
    label: "Reel #3",
    shortTitle: "don’t party with me",
    badgeText: "€26 · Pure static",
    isLiveTee: true,
    images: ["/src/assets/images/bestseller_03_party_1797975042819.jpg"],
    template: "pure_static",
    durationSec: 5,
    hookText: "",
    textStyle: "tiktok_clean",
    captionEn: "fair warning. link in bio.",
    hashtagsEn: ["#coldfax", "#statementtee", "#boxytee", "#outfitinspo", "#unhingedhumor"],
    audioSuggestion: "Late-night bassline / club house loop",
    postingNote: "Day 3 · 21:00 CET (Fri/Sat prime)",
    whyItWorks: "Clean static frame lets the warm night bokeh + bold serif carry the scroll-stop.",
  },
  {
    id: "reel-04-wrong",
    label: "Reel #4",
    shortTitle: "i may be wrong",
    badgeText: "€26 · Pure static",
    isLiveTee: true,
    images: ["/src/assets/images/bestseller_04_wrong_1797975043801.jpg"],
    template: "pure_static",
    durationSec: 5,
    hookText: "",
    textStyle: "tiktok_clean",
    captionEn: "happened once in 2019. link in bio.",
    hashtagsEn: ["#coldfax", "#dailyfit", "#menswear", "#womensstreetwear", "#shopsmall"],
    audioSuggestion: "Clean lo-fi / cafe groove",
    postingNote: "Day 4 · 19:00 CET (UK + US East)",
    whyItWorks: "Evergreen Etsy #1 seller — zero extra text needed.",
  },
  {
    id: "reel-05-trusts-me",
    label: "Reel #5",
    shortTitle: "she trusts me.",
    badgeText: "€26 · Pure static",
    isLiveTee: true,
    images: ["/src/assets/images/bestseller_05_trusts_me_1797975044253.jpg"],
    template: "pure_static",
    durationSec: 5,
    hookText: "",
    textStyle: "tiktok_clean",
    captionEn: "send this to someone brave. link in bio.",
    hashtagsEn: ["#coldfax", "#backprinttee", "#heavyweighttee", "#streetwear", "#funnyshirt"],
    audioSuggestion: "Punchy hip-hop groove / trending clip",
    postingNote: "Day 5 · 20:30 CET (UK + US East)",
    whyItWorks: "5 words read in 0.5 seconds — high loop & DM send rate.",
  },
  {
    id: "reel-06-too-much",
    label: "Reel #6",
    shortTitle: "if i’m too much",
    badgeText: "€26 · Pure static",
    isLiveTee: true,
    images: ["/src/assets/images/bestseller_06_too_much_1797975043709.jpg"],
    template: "pure_static",
    durationSec: 5,
    hookText: "",
    textStyle: "tiktok_clean",
    captionEn: "not lowering the volume. link in bio.",
    hashtagsEn: ["#coldfax", "#graphictshirt", "#relatable", "#minimalstreetwear", "#fitcheck"],
    audioSuggestion: "Smooth indie pop / confident vocal clip",
    postingNote: "Day 6 · 19:15 CET (UK + US East)",
    whyItWorks: "Closes the 3×2 alternating black/white checkerboard perfectly.",
  },
];
