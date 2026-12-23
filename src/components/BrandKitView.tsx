import React, { useState } from "react";
import { Copy, Download } from "lucide-react";
import {
  BRAND_BANNER_DESKTOP_SRC,
  BRAND_BANNER_MOBILE_SRC,
  BRAND_BANNER_STUDIO_SRC,
  downloadDesktopHeroBannerPng,
  downloadHighlightCoverPng,
  downloadMobileHeroBannerPng,
  downloadProfileAvatarPng,
  downloadStudioBannerPng,
} from "../utils/brandAssets";
import { downloadVerifiedImage } from "../utils/exportCanvas";

interface BrandKitViewProps {
  onCopy: (text: string, label: string) => void;
}

const HIGHLIGHT_LABELS = ["Shop", "Drops", "Fit", "FAQ"];

const COPY_BLOCKS: { id: string; title: string; subtitle: string; content: string }[] = [
  {
    id: "ig-handle",
    title: "Handle & Nome Profilo Instagram / TikTok",
    subtitle: "Impostazioni profilo IG & TikTok",
    content: `Handle: @cold.fax
Nome: Cold Fax | Wear Your Thoughts
Categoria: Abbigliamento (brand)`,
  },
  {
    id: "ig-bio",
    title: "Bio Instagram definitiva (stile @dumbbfax)",
    subtitle: "4 righe esatte · 0 seguiti",
    content: `Wear your thoughts.
DMs are open for custom shirts.
Worldwide shipping 🌍
Shop link ↓`,
  },
  {
    id: "tiktok-bio",
    title: "Bio TikTok (corta ≤ 80 caratteri)",
    subtitle: "Ottimizzata per link in bio",
    content: `wear your thoughts. heavyweight back-print tees ↓`,
  },
  {
    id: "store-announcement",
    title: "Barra annunci store (Announcement Bar)",
    subtitle: "In alto su Fourthwall / Shopify",
    content: `Bundle 2 magliette: -€10 automatico · Spedizione gratuita sopra €65 · Stampa on-demand 240 g/m²`,
  },
  {
    id: "store-hero",
    title: "Titolo & Sottotitolo Banner Store",
    subtitle: "Hero principale homepage",
    content: `Titolo: Wear your thoughts.
Sottotitolo: Magliette heavyweight 240 g/m² stampate sul retro. Frasi secche, inchiostro opaco, zero loghi inutili.
Pulsante CTA: Shop Drop 01`,
  },
  {
    id: "store-about-it",
    title: "Descrizione Store / Pagina About (Italiano)",
    subtitle: "Da incollare su Fourthwall → Pages / About",
    content: `cold.fax è un brand indipendente nato per chi preferisce far parlare la schiena al posto delle small talk. Ogni t-shirt è realizzata on-demand su cotone heavyweight unisex oversize (240 g/m²) con stampa DTG opaca integrata nel tessuto. Nessun magazzino, zero sprechi, spedizione in tutta Europa.`,
  },
  {
    id: "store-about-en",
    title: "Descrizione Store / About (Inglese — se vendi worldwide)",
    subtitle: "Versione internazionale pulita",
    content: `cold.fax turns quiet thoughts into heavyweight back-print tees. Every piece is printed on demand on 240gsm unisex boxy cotton using matte DTG ink embedded directly into the fabric. Made to order, shipped worldwide.`,
  },
  {
    id: "dm-automation",
    title: "Messaggio DM automatico (ManyChat)",
    subtitle: "Parole chiave: CASH · PATTERN · WORSE · LINK",
    content: `Ecco il link diretto al drop cold.fax 👇
[INCOLLA LINK PRODOTTO]

Se prendi 2 magliette si attiva subito lo sconto -€10 in carrello. Scrivi qui se hai dubbi sulla taglia.`,
  },
  {
    id: "store-faq",
    title: "FAQ pronte per lo store (Copia-incolla)",
    subtitle: "Riduce i dubbi e alza le conversioni",
    content: `Vestibilità: Unisex boxy oversize. Prendi la tua taglia abituale per un fit ampio o una taglia in meno per un fit più asciutto.

Tempi di consegna: Stampiamo on-demand in 2–4 giorni lavorativi + spedizione tracciata UE in 3–5 giorni.

Lavaggio: Al rovescio a 30°C, zero asciugatrice, non stirare direttamente sulla stampa.

Resi e cambi taglia: Hai 14 giorni dalla consegna per richiedere cambio taglia o rimborso scrivendo in DM a @cold.fax.`,
  },
];

export const BrandKitView: React.FC<BrandKitViewProps> = ({ onCopy }) => {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const runDownload = async (
    key: string,
    fn: () => Promise<void>,
    okMsg: string
  ) => {
    setBusyKey(key);
    try {
      await fn();
      onCopy("", okMsg);
    } catch {
      onCopy("", "Errore esportazione file, riprova.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopyEverything = () => {
    const joined = COPY_BLOCKS.map(
      (b) => `=== ${b.title} ===\n${b.content}`
    ).join("\n\n");
    onCopy(joined, "Tutto il kit testi cold.fax copiato");
  };

  return (
    <section className="space-y-12">
      {/* Intro Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2DC] pb-8 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl">
            Foto, Banner & Testi · cold.fax
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C5C57] sm:text-base">
            Tutto quello che ti serve per completare <strong>Fourthwall</strong>,{" "}
            <strong>Instagram</strong> e <strong>TikTok</strong> oggi: logo
            profilo, banner desktop e mobile, copertine Storie in evidenza e
            tutti i testi pronti da incollare.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyEverything}
          className="flex cursor-pointer items-center gap-1.5 self-start whitespace-nowrap rounded-md bg-[#111110] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2A2A27] md:self-auto"
        >
          <Copy className="h-3.5 w-3.5" />
          Copia tutti i testi
        </button>
      </div>

      {/* 01. Profile Logo / Avatar */}
      <div className="space-y-5">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#111110]">
            01. Logo & Foto profilo (1080×1080 PNG)
          </h3>
          <p className="mt-1 text-xs text-[#5C5C57]">
            Usa la versione nera come foto profilo IG/TikTok e favicon dello
            store, identica allo stile del profilo di riferimento.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 rounded-md border border-[#E2E2DC] bg-white p-5">
            <div className="flex aspect-square items-center justify-center rounded-full bg-[#0B0B0C] font-serif text-3xl font-bold italic tracking-tight text-[#F7F7F5]">
              ColdFax
            </div>
            <div className="text-xs text-[#5C5C57]">Logo scuro · IG / TikTok</div>
            <button
              type="button"
              disabled={busyKey === "logo-dark"}
              onClick={() =>
                runDownload(
                  "logo-dark",
                  () => downloadProfileAvatarPng("dark"),
                  "Logo nero 1080×1080 scaricato"
                )
              }
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#111110] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2A2A27] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              Scarica nero (.png)
            </button>
          </div>

          <div className="space-y-3 rounded-md border border-[#E2E2DC] bg-white p-5">
            <div className="flex aspect-square items-center justify-center rounded-full border border-[#E2E2DC] bg-[#F7F7F5] font-serif text-3xl font-bold italic tracking-tight text-[#111110]">
              ColdFax
            </div>
            <div className="text-xs text-[#5C5C57]">
              Logo chiaro · Store / Packing
            </div>
            <button
              type="button"
              disabled={busyKey === "logo-light"}
              onClick={() =>
                runDownload(
                  "logo-light",
                  () => downloadProfileAvatarPng("light"),
                  "Logo bianco 1080×1080 scaricato"
                )
              }
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#111110] bg-white px-3 py-2 text-xs font-semibold text-[#111110] hover:bg-[#F7F7F5] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              Scarica bianco (.png)
            </button>
          </div>
        </div>
      </div>

      {/* 02. Store Banners (Desktop, Studio Collection, Mobile) */}
      <div className="space-y-5 border-t border-[#E2E2DC] pt-10">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#111110]">
            02. Banner dello store (Fourthwall / Shopify)
          </h3>
          <p className="mt-1 text-xs text-[#5C5C57]">
            Puoi scaricare sia il banner finito con la scritta{" "}
            <strong>cold.fax</strong> sia la foto pulita senza testo (se vuoi
            usare i titoli nativi dell’editor di Fourthwall).
          </p>
        </div>

        <div className="space-y-8">
          {/* Desktop Hero Banner */}
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#111110]">
              <img
                src={BRAND_BANNER_DESKTOP_SRC}
                alt="Banner principale desktop store cold.fax"
                referrerPolicy="no-referrer"
                className="aspect-[16/7] w-full object-cover object-[50%_36%]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B0C]/90 via-[#0B0B0C]/50 to-transparent"
              />
              <div className="absolute inset-y-0 left-0 flex flex-col justify-center px-6 sm:px-12">
                <span className="text-[10px] font-medium tracking-wider text-[#F7F7F5]/75 sm:text-xs">
                  DROP 01 · HEAVYWEIGHT 240 G/M²
                </span>
                <span className="font-serif mt-1 text-3xl font-bold italic text-[#F7F7F5] sm:text-6xl">
                  cold.fax
                </span>
                <span className="mt-1 text-xs text-[#EAEAE5] sm:text-lg">
                  Wear your thoughts.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5C5C57]">
                Hero Homepage Desktop · <strong>1920×860 px</strong>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyKey === "banner-desktop"}
                  onClick={() =>
                    runDownload(
                      "banner-desktop",
                      downloadDesktopHeroBannerPng,
                      "Banner desktop 1920×860 scaricato"
                    )
                  }
                  className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A27] disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  Scarica con scritta (.png)
                </button>
                <button
                  type="button"
                  disabled={busyKey === "banner-desktop-clean"}
                  onClick={() =>
                    runDownload(
                      "banner-desktop-clean",
                      () =>
                        downloadVerifiedImage(
                          BRAND_BANNER_DESKTOP_SRC,
                          "coldfax-banner-desktop-pulito",
                          "jpeg"
                        ),
                      "Foto desktop pulita scaricata"
                    )
                  }
                  className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:border-[#111110]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Foto pulita (.jpg)
                </button>
              </div>
            </div>
          </div>

          {/* Studio Collection Banner */}
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#EAEAE5]">
              <img
                src={BRAND_BANNER_STUDIO_SRC}
                alt="Banner collezione magliette bianca e nera cold.fax"
                referrerPolicy="no-referrer"
                className="aspect-[16/7] w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-white/15"
              >
                <span className="font-serif text-3xl font-bold italic text-[#111110] sm:text-5xl">
                  ColdFax
                </span>
                <span className="mt-1 text-xs font-medium text-[#2E2E2B] sm:text-sm">
                  Unisex boxy oversize · Stampa DTG opaca
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5C5C57]">
                Banner Collezione / About · <strong>1920×860 px</strong>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyKey === "banner-studio"}
                  onClick={() =>
                    runDownload(
                      "banner-studio",
                      downloadStudioBannerPng,
                      "Banner collezione 1920×860 scaricato"
                    )
                  }
                  className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A27] disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  Scarica con scritta (.png)
                </button>
                <button
                  type="button"
                  disabled={busyKey === "banner-studio-clean"}
                  onClick={() =>
                    runDownload(
                      "banner-studio-clean",
                      () =>
                        downloadVerifiedImage(
                          BRAND_BANNER_STUDIO_SRC,
                          "coldfax-banner-collezione-pulito",
                          "jpeg"
                        ),
                      "Foto collezione pulita scaricata"
                    )
                  }
                  className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:border-[#111110]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Foto pulita (.jpg)
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Banner + Story Highlights Row */}
          <div className="grid grid-cols-1 gap-8 pt-2 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-4">
              <div className="relative mx-auto max-w-[260px] overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#111110] lg:mx-0">
                <img
                  src={BRAND_BANNER_MOBILE_SRC}
                  alt="Banner mobile store cold.fax"
                  referrerPolicy="no-referrer"
                  className="aspect-[4/5] w-full object-cover object-[50%_35%]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0B0B0C]/90 via-[#0B0B0C]/50 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-6 text-center">
                  <div className="font-serif text-3xl font-bold italic text-[#F7F7F5]">
                    cold.fax
                  </div>
                  <div className="mt-1 text-[11px] text-[#EAEAE5]">
                    Wear your thoughts.
                  </div>
                </div>
              </div>
              <div className="space-y-2 text-center lg:text-left">
                <div className="text-xs text-[#5C5C57]">
                  Banner Mobile / Story · <strong>1080×1350 px</strong>
                </div>
                <button
                  type="button"
                  disabled={busyKey === "banner-mobile"}
                  onClick={() =>
                    runDownload(
                      "banner-mobile",
                      downloadMobileHeroBannerPng,
                      "Banner mobile 1080×1350 scaricato"
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A27] disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  Scarica mobile (.png)
                </button>
              </div>
            </div>

            {/* 03. IG Highlights */}
            <div className="space-y-4 lg:col-span-8">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#111110]">
                  03. Copertine Storie in Evidenza IG (1080×1080)
                </h3>
                <p className="mt-1 text-xs text-[#5C5C57]">
                  Minimali su fondo nero con anello sottile bianco: crea 4
                  cartelle in evidenza subito sotto la bio.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {HIGHLIGHT_LABELS.map((label) => (
                  <div
                    key={label}
                    className="flex flex-col items-center gap-3 rounded-md border border-[#E2E2DC] bg-white p-4"
                  >
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-[#0B0B0C] font-serif text-lg font-bold italic text-[#F7F7F5] outline-1 -outline-offset-8 outline-white/20">
                      {label}
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === `hl-${label}`}
                      onClick={() =>
                        runDownload(
                          `hl-${label}`,
                          () => downloadHighlightCoverPng(label),
                          `Copertina "${label}" scaricata`
                        )
                      }
                      className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-md border border-[#E2E2DC] bg-[#F7F7F5] px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110] disabled:opacity-60"
                    >
                      <Download className="h-3 w-3" />
                      {label}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 04. Copy-Paste Texts for IG, TikTok, Fourthwall & ManyChat */}
      <div className="space-y-5 border-t border-[#E2E2DC] pt-10">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#111110]">
            04. Tutti i testi pronti da copiare (IG · TikTok · Store · DM)
          </h3>
          <p className="mt-1 text-xs text-[#5C5C57]">
            Incollali direttamente nel profilo Instagram, su TikTok, nelle
            pagine di Fourthwall e nell’automazione commenti ManyChat.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {COPY_BLOCKS.map((block) => (
            <div
              key={block.id}
              className="flex flex-col justify-between gap-3 rounded-md border border-[#E2E2DC] bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-[#111110]">
                      {block.title}
                    </h4>
                    <div className="mt-0.5 text-[11px] text-[#5C5C57]">
                      {block.subtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopy(block.content, `${block.title} copiato`)}
                    className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-[#F7F7F5] px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                  >
                    <Copy className="h-3 w-3" />
                    Copia
                  </button>
                </div>
                <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#3E3E3A]">
                  {block.content}
                </pre>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
