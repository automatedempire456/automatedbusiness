import type {
  AutomationGuideBlock,
  AutopilotPost,
  GrowthRoutineItem,
} from "../types";

export const INITIAL_READY_POSTS: AutopilotPost[] = [
  {
    id: "ap-bs1",
    dayLabel: "Post 01 · Oggi",
    phrase: "I’m not flirting, I’m just hot and friendly.",
    shirtText: "I’M NOT FLIRTING\nI’M JUST HOT\nAND FRIENDLY.",
    teeColor: "black",
    fontId: "garamond_soft",
    caption: "not my fault you took it personally.",
    bestTime: "19:30",
    hashtags: ["#coldfax", "#backprinttee", "#blacktee", "#streetwear"],
    generatedImage: "/src/assets/images/bestseller_01_flirting_1797975043563.jpg",
    aiMockupPrompt:
      'Candid documentary street photo from behind a young adult in a heavyweight matte black oversized tee. Cream condensed serif bold typography printed into fabric folds: "I’M NOT FLIRTING" / "I’M JUST HOT" / "AND FRIENDLY.".',
  },
  {
    id: "ap-bs2",
    dayLabel: "Post 02 · Domani",
    phrase: "someone’s therapist definitely knows my full name.",
    shirtText: "someone’s therapist\ndefinitely knows\nmy full name.",
    teeColor: "white",
    fontId: "garamond_soft",
    caption: "and honestly i deserve credit.",
    bestTime: "20:00",
    hashtags: ["#coldfax", "#whitetee", "#backprinttee", "#relatable"],
    generatedImage: "/src/assets/images/bestseller_02_therapist_1797975043219.jpg",
    aiMockupPrompt:
      'Candid documentary street photo from behind a young adult in a heavyweight crisp white oversized tee. Deep black condensed serif bold ink embedded into cotton creases: "someone’s therapist" / "definitely knows" / "my full name.".',
  },
  {
    id: "ap-bs3",
    dayLabel: "Post 03 · Dopodomani",
    phrase: "she trusts me. big mistake.",
    shirtText: "she trusts me.\nbig mistake.",
    teeColor: "black",
    fontId: "garamond_soft",
    caption: "send this to someone brave.",
    bestTime: "20:30",
    hashtags: ["#coldfax", "#blacktee", "#couplehumor", "#backprinttee"],
    generatedImage: "/src/assets/images/bestseller_05_trusts_me_1797975044253.jpg",
    aiMockupPrompt:
      'Candid golden-hour street photo from behind a young man in a heavyweight matte black oversized tee. Warm cream condensed serif bold lettering integrated into cotton texture: "she trusts me." / "big mistake.".',
  },
];

export const AUTOMATION_GUIDES: AutomationGuideBlock[] = [
  {
    id: "auto-1",
    title: "1. Collega Printify / Printful allo store",
    tools: "Shopify (€1/mese trial) o Etsy · Printify / Gelato",
    steps: [
      "Apri Shopify (scelta consigliata per margine e link diretto) oppure Fourthwall se vuoi zero costi fissi.",
      "Dal dashboard Printify/Printful: My Stores → Connect → Shopify → installa l’app ufficiale e conferma la sincronizzazione ordini.",
      "Imposta fulfillment automatico ('Automatically submit orders after 1 hour') così ogni vendita parte in stampa senza toccare nulla.",
      "Configura tariffe spedizione semplici: Gratuita sopra 45€ o fissa €4.90 (inclusa nel prezzo se vendi a €36–€39).",
    ],
  },
  {
    id: "auto-2",
    title: "2. Collega lo store a Instagram",
    tools: "Meta Business Suite · Shopify Facebook & Instagram channel",
    steps: [
      "Trasforma @cold.fax in account Professional (Business o Creator) e collegalo a una Pagina Facebook dedicata.",
      "Su Shopify installa 'Facebook & Instagram' (gratuita) → attiva sincronizzazione catalogo prodotti.",
      "Inserisci il link diretto alla collezione Top 5 in bio (o link diretto Beacons/Linktree se usi più link).",
      "Attiva DM automation base (es. ManyChat gratuito: chi commenta 'LINK' riceve il link del prodotto in privato in 2 secondi).",
    ],
  },
  {
    id: "auto-3",
    title: "3. Auto-publishing giornaliero (zero lavoro manuale)",
    tools: "Buffer / Later (facili) oppure Make.com / n8n (full auto)",
    steps: [
      "Opzione semplice (10 min/settimana): usa Buffer o Later gratuiti. La domenica genera il 'Piano settimanale' qui sopra, crea i 7 mockup su ChatGPT, carica tutto in coda automatica (19:00–20:30) e dimenticati di pubblicare.",
      "Opzione veloce con AI visuale: Predis.ai collegato a Instagram Business per programmare caroselli e statici ricorrenti.",
      "Opzione full-autopilot (Make.com o n8n): Google Sheet (riga = frase, caption, URL immagine, stato='ready') → modulo Schedule (19:30 ogni giorno) → Instagram for Business 'Create Photo Post' → aggiorna riga a 'posted' + cross-post su TikTok/Threads.",
    ],
  },
];

export const GROWTH_ROUTINE: GrowthRoutineItem[] = [
  {
    id: "gr-1",
    cadence: "Ogni giorno",
    task: "1 post fisso tra 18:45 e 21:00 alternando bianca / nera (griglia scacchiera)",
    target: "10 min (programmato)",
  },
  {
    id: "gr-2",
    cadence: "Ogni giorno",
    task: "10–15 commenti secchi/ironici sotto post di account target (18–28, memepage estetiche, fashion)",
    target: "10 min",
  },
  {
    id: "gr-3",
    cadence: "Ogni giorno",
    task: "Reposta il post del giorno nelle Stories con link prodotto pulito e zero sticker chiassosi",
    target: "2 min",
  },
  {
    id: "gr-4",
    cadence: "Ogni settimana",
    task: "Genera i 7 post settimanali in blocco e schedula tutto la domenica sera",
    target: "30 min / sett",
  },
  {
    id: "gr-5",
    cadence: "Ogni settimana",
    task: "Individua i 2 post con più salvataggi/condivisioni e ripubblicali su TikTok + come Reel 5 sec",
    target: "KPI: salvataggi > 2%",
  },
  {
    id: "gr-6",
    cadence: "Ogni settimana",
    task: "Sostituisci nello store il modello più debole con una nuova frase vincente dei commenti",
    target: "Catalogo snello: Top 5",
  },
];
