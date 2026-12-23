import type { StoreProduct, StoreSize } from "../types";

export const AVAILABLE_SIZES: StoreSize[] = ["S", "M", "L", "XL", "XXL"];

export const BUNDLE_DISCOUNT_EUR = 10; // -10€ ogni 2 magliette
export const FREE_SHIPPING_THRESHOLD_EUR = 50;
export const STANDARD_SHIPPING_EUR = 4.9;

export const SIZE_GUIDE_ROWS: {
  size: StoreSize;
  chestCm: string;
  lengthCm: string;
  fitNote: string;
}[] = [
  { size: "S", chestCm: "52", lengthCm: "69", fitNote: "160–170 cm" },
  { size: "M", chestCm: "55", lengthCm: "72", fitNote: "170–178 cm" },
  { size: "L", chestCm: "58", lengthCm: "74", fitNote: "178–185 cm" },
  { size: "XL", chestCm: "61", lengthCm: "76", fitNote: "185–192 cm" },
  { size: "XXL", chestCm: "64", lengthCm: "78", fitNote: "Fit extra oversize" },
];

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: "prod-bs-flirting",
    slug: "im-not-flirting-just-hot-and-friendly",
    title: "I’m not flirting, I’m just hot and friendly.",
    phrase: "I’m not flirting, I’m just hot and friendly.",
    shirtText: "I’M NOT FLIRTING\nI’M JUST HOT\nAND FRIENDLY.",
    color: "black",
    colorLabel: "Nero opaco",
    priceEur: 26,
    compareAtEur: 34,
    image: "/src/assets/images/bestseller_01_flirting_1797975043563.jpg",
    collection: "bestsellers",
    tag: "#1 Bestseller",
    gsm: "240 g/m²",
    fit: "Unisex boxy oversize",
    description:
      "The #1 highest-converting dating/confidence back-print format across US & UK social stores. Heavyweight matte cotton with bold condensed cream serif lettering.",
    viralHook: "honestly just trying to be polite.",
    viralWhy:
      "Exact #1 seller format on NOFLTRS: playful confidence beats sad/broke jokes every single time for impulse & gift buys.",
    caption: "not my fault you took it personally.",
    hashtags: ["#coldfax", "#backprinttee", "#blacktee", "#streetwear"],
    bestTime: "19:30",
    ctaComment: "Comment HOT for the link",
    audioVibe: "Clean confident hip-hop / R&B beat",
  },
  {
    id: "prod-bs-therapist",
    slug: "someones-therapist-knows-my-full-name",
    title: "someone’s therapist definitely knows my full name.",
    phrase: "someone’s therapist definitely knows my full name.",
    shirtText: "someone’s therapist\ndefinitely knows\nmy full name.",
    color: "white",
    colorLabel: "Bianco ottico",
    priceEur: 26,
    compareAtEur: 34,
    image: "/src/assets/images/bestseller_02_therapist_1797975043219.jpg",
    collection: "bestsellers",
    tag: "Top Viral",
    gsm: "240 g/m²",
    fit: "Unisex boxy oversize",
    description:
      "Massive bestseller across Etsy, NOFLTRS, and TikTok Shop. Crisp heavyweight white blank with deep matte black editorial serif print on the upper back.",
    viralHook: "pov: your ex just booked an extra session",
    viralWhy:
      "Triggers instant friend-tagging and DM shares in the 18–28 dating demographic — huge organic reach and gift conversion.",
    caption: "and honestly i deserve credit.",
    hashtags: ["#coldfax", "#whitetee", "#backprinttee", "#relatable"],
    bestTime: "20:00",
    ctaComment: "Comment NAME for the link",
    audioVibe: "Dry comedic audio or chill indie beat",
  },
  {
    id: "prod-bs-party",
    slug: "dont-party-with-me-plans-tomorrow",
    title: "don’t party with me if you have plans tomorrow.",
    phrase: "don’t party with me if you have plans tomorrow.",
    shirtText: "don’t party with me\nif you have plans\ntomorrow.",
    color: "black",
    colorLabel: "Charcoal washed",
    priceEur: 26,
    compareAtEur: 34,
    image: "/src/assets/images/bestseller_03_party_1797975042819.jpg",
    collection: "bestsellers",
    tag: "Bestseller",
    gsm: "240 g/m²",
    fit: "Unisex boxy oversize",
    description:
      "Nightlife staple on washed charcoal heavyweight cotton. Warm off-white condensed serif ink blended seamlessly into the garment texture.",
    viralHook: "wearing this warning label tonight.",
    viralWhy:
      "Proven nightlife/weekend buyer magnet: friends buy it as a birthday or trip tee in pairs.",
    caption: "fair warning.",
    hashtags: ["#coldfax", "#nightout", "#blacktee", "#backprint"],
    bestTime: "21:00",
    ctaComment: "Comment PARTY for the link",
    audioVibe: "Late-night bassline / club house loop",
  },
  {
    id: "prod-bs-wrong",
    slug: "i-may-be-wrong-highly-unlikely",
    title: "i may be wrong, but it’s highly unlikely.",
    phrase: "i may be wrong, but it’s highly unlikely.",
    shirtText: "i may be wrong,\nbut it’s highly\nunlikely.",
    color: "white",
    colorLabel: "Bianco ottico",
    priceEur: 26,
    compareAtEur: 34,
    image: "/src/assets/images/bestseller_04_wrong_1797975043801.jpg",
    collection: "bestsellers",
    tag: "Etsy #1",
    gsm: "240 g/m²",
    fit: "Unisex boxy oversize",
    description:
      "Evergreen deadpan bestseller with thousands of verified marketplace sales. Clean European café aesthetic on thick matte off-white cotton.",
    viralHook: "saving everyone some time today.",
    viralWhy:
      "Ultra-broad audience (20–45) with massive giftability — low friction impulse purchase at €26.",
    caption: "happened once in 2019.",
    hashtags: ["#coldfax", "#whitetee", "#deadpanhumor", "#minimalstreetwear"],
    bestTime: "19:00",
    ctaComment: "Comment WRONG for the link",
    audioVibe: "Espresso cafe beat / clean lo-fi",
  },
  {
    id: "prod-bs-trusts-me",
    slug: "she-trusts-me-big-mistake",
    title: "she trusts me. big mistake.",
    phrase: "she trusts me. big mistake.",
    shirtText: "she trusts me.\nbig mistake.",
    color: "black",
    colorLabel: "Nero opaco",
    priceEur: 26,
    compareAtEur: 34,
    image: "/src/assets/images/bestseller_05_trusts_me_1797975044253.jpg",
    collection: "bestsellers",
    tag: "Viral Gift",
    gsm: "240 g/m²",
    fit: "Unisex boxy oversize",
    description:
      "Short 5-word punchline built to read instantly from across the street. Matte cream serif ink on jet-black boxy cotton.",
    viralHook: "pov: you let him pick his own outfit",
    viralWhy:
      "Huge boyfriend-gift / couple-joke conversion angle on TikTok and IG Reels; 5 words = instant 0.5s read.",
    caption: "send this to someone brave.",
    hashtags: ["#coldfax", "#blacktee", "#couplehumor", "#backprinttee"],
    bestTime: "20:30",
    ctaComment: "Comment TRUST for the link",
    audioVibe: "Punchy hip-hop groove / trending meme sound",
  },
  {
    id: "prod-bs-too-much",
    slug: "if-im-too-much-go-find-less",
    title: "if i’m too much, go find less.",
    phrase: "if i’m too much, go find less.",
    shirtText: "if i’m too much,\ngo find less.",
    color: "white",
    colorLabel: "Panna / Off-white",
    priceEur: 26,
    compareAtEur: 34,
    image: "/src/assets/images/bestseller_06_too_much_1797975043709.jpg",
    collection: "bestsellers",
    tag: "Evergreen",
    gsm: "240 g/m²",
    fit: "Unisex boxy oversize",
    description:
      "Direct two-line statement printed crisp in deep matte black across cream heavyweight cotton. Boxy unisex fit, clean collar, zero clutter.",
    viralHook: "gentle reminder for the week.",
    viralWhy:
      "Evergreen high-converting women's & unisex slogan — huge saves and repeat orders.",
    caption: "not lowering the volume.",
    hashtags: ["#coldfax", "#creamtee", "#backprinttee", "#streetwear"],
    bestTime: "19:15",
    ctaComment: "Comment LESS for the link",
    audioVibe: "Smooth indie pop or confident vocal clip",
  },
];

export function formatEur(amount: number): string {
  return `€${amount.toFixed(2).replace(".", ",")}`;
}
