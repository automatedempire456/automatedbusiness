import React, { useMemo, useState } from "react";
import { ArrowRight, Shirt, X } from "lucide-react";
import {
  AVAILABLE_SIZES,
  BUNDLE_DISCOUNT_EUR,
  FREE_SHIPPING_THRESHOLD_EUR,
  formatEur,
} from "../data/storeData";
import type { StoreProduct, StoreSize } from "../types";

interface StoreViewProps {
  products: StoreProduct[];
  onSelectProduct: (product: StoreProduct) => void;
  onAddToCart: (product: StoreProduct, size: StoreSize, quantity: number) => void;
  onNavigateToSetup: () => void;
  onNavigateToViral: () => void;
}

type StoreFilter = "tutti" | "black" | "white";

export const StoreView: React.FC<StoreViewProps> = ({
  products,
  onSelectProduct,
  onAddToCart,
  onNavigateToSetup,
  onNavigateToViral,
}) => {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [filter, setFilter] = useState<StoreFilter>("tutti");
  const [heroSize, setHeroSize] = useState<StoreSize>("L");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const flagship = products[0];

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (filter === "black") return p.color === "black";
      if (filter === "white") return p.color === "white";
      return true;
    });
  }, [products, filter]);

  const markFailed = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  const scrollToCatalog = () => {
    document
      .getElementById("coldfax-catalog")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="space-y-14">
      {/* Slim dismissible announcement strip (<= 36px) */}
      {bannerVisible && (
        <div className="-mt-6 flex min-h-9 items-center justify-between gap-4 border-b border-[#E2E2DC] py-2 text-xs text-[#111110]">
          <span className="truncate">
            Bundle 2 magliette: <strong>-{formatEur(BUNDLE_DISCOUNT_EUR)}</strong>{" "}
            automatici in carrello · Spedizione gratis sopra{" "}
            <strong>{formatEur(FREE_SHIPPING_THRESHOLD_EUR)}</strong>
          </span>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Chiudi avviso"
            className="shrink-0 cursor-pointer text-[#5C5C57] hover:text-[#111110]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Storefront Hero Split (1 dominant visual anchor + fast add-to-cart) */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-between gap-7 lg:col-span-6">
          <div>
            <div className="text-xs text-[#5C5C57]">
              Drop 01 · Heavyweight 240 g/m² · Unisex oversize
            </div>
            <h1 className="font-display mt-3 text-balance text-[clamp(2.25rem,4.2vw,3.6rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-[#111110]">
              Wear your thoughts.
            </h1>
            <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-[#5C5C57]">
              Magliette stampate sul retro in cotone pesante opaco. Frasi secche
              pensate per fermare lo scroll e reggere ogni lavaggio.
            </p>

            {/* Flagship quick purchase box */}
            <div className="mt-7 border-y border-[#E2E2DC] py-5">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <span className="text-xs text-[#5C5C57]">
                    Pezzo di punta · {flagship.colorLabel}
                  </span>
                  <h2 className="font-display mt-0.5 text-xl font-semibold text-[#111110]">
                    “{flagship.title}”
                  </h2>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono text-xl font-semibold tabular-nums text-[#111110]">
                    {formatEur(flagship.priceEur)}
                  </div>
                  {flagship.compareAtEur && (
                    <div className="font-mono text-xs tabular-nums text-[#5C5C57] line-through">
                      {formatEur(flagship.compareAtEur)}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {AVAILABLE_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setHeroSize(sz)}
                    className={`h-10 w-12 cursor-pointer rounded-md border text-xs font-semibold transition-colors ${
                      heroSize === sz
                        ? "border-[#111110] bg-[#111110] text-white"
                        : "border-[#E2E2DC] bg-white text-[#111110] hover:border-[#111110]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onAddToCart(flagship, heroSize, 1)}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#111110] px-6 py-3.5 text-sm font-semibold text-[#F7F7F5] transition-colors hover:bg-[#2A2A27]"
            >
              Aggiungi al carrello — {formatEur(flagship.priceEur)}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={scrollToCatalog}
              className="cursor-pointer whitespace-nowrap rounded-md border border-[#111110] bg-transparent px-5 py-3.5 text-sm font-semibold text-[#111110] transition-colors hover:bg-white"
            >
              Vedi tutto il drop
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectProduct(flagship)}
          className="group relative cursor-pointer overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#1F2022] text-left lg:col-span-6"
        >
          {!failedImages[flagship.id] ? (
            <img
              src={flagship.image}
              alt={`Maglietta cold.fax: ${flagship.title}`}
              referrerPolicy="no-referrer"
              onError={() => markFailed(flagship.id)}
              className="aspect-[3/4] h-full max-h-[560px] w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.015]"
            />
          ) : (
            <div className="flex aspect-[3/4] h-full w-full items-center justify-center bg-[#232426]">
              <Shirt className="h-12 w-12 text-neutral-500" strokeWidth={1.25} />
            </div>
          )}
        </button>
      </section>

      {/* 4-column Full-Width Conversion Trust Strip */}
      <section className="grid grid-cols-2 gap-6 border-y border-[#E2E2DC] py-6 md:grid-cols-4">
        <div>
          <div className="font-mono text-lg font-semibold tabular-nums text-[#111110]">
            240 g/m²
          </div>
          <div className="mt-1 text-xs text-[#5C5C57]">
            Cotone pesante spazzolato
          </div>
        </div>
        <div>
          <div className="font-mono text-lg font-semibold tabular-nums text-[#111110]">
            3–5 giorni
          </div>
          <div className="mt-1 text-xs text-[#5C5C57]">
            Stampa on-demand & spedizione UE
          </div>
        </div>
        <div>
          <div className="font-mono text-lg font-semibold tabular-nums text-[#111110]">
            -{formatEur(BUNDLE_DISCOUNT_EUR)}
          </div>
          <div className="mt-1 text-xs text-[#5C5C57]">
            Ogni 2 magliette nel carrello
          </div>
        </div>
        <div>
          <div className="font-mono text-lg font-semibold tabular-nums text-[#111110]">
            14 giorni
          </div>
          <div className="mt-1 text-xs text-[#5C5C57]">
            Cambio taglia e reso semplice
          </div>
        </div>
      </section>

      {/* Featured Collection Grid (3-column uniform 3:4 cards) */}
      <section id="coldfax-catalog" className="space-y-8 scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111110] sm:text-3xl">
              01. Catalogo Drop @cold.fax
            </h2>
            <p className="mt-1 text-sm text-[#5C5C57]">
              Tutte le foto sono scatti candid con scritte stampate nel tessuto,
              pronte sia per vendere che per pubblicare su IG/TikTok.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-md bg-[#EFEFEC] p-1">
            {(
              [
                { id: "tutti", label: `Tutti (${products.length})` },
                { id: "black", label: "Nere (3)" },
                { id: "white", label: "Bianche (3)" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === tab.id
                    ? "bg-white text-[#111110] shadow-xs"
                    : "text-[#5C5C57] hover:text-[#111110]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="group flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="block w-full cursor-pointer overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#EAEAE5] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110]"
                >
                  {!failedImages[product.id] ? (
                    <img
                      src={product.image}
                      alt={`Maglietta cold.fax: ${product.title}`}
                      referrerPolicy="no-referrer"
                      onError={() => markFailed(product.id)}
                      className="aspect-[3/4] w-full object-cover object-center transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-[1.015]"
                    />
                  ) : (
                    <div className="flex aspect-[3/4] w-full items-center justify-center bg-[#232426]">
                      <Shirt
                        className="h-10 w-10 text-neutral-500"
                        strokeWidth={1.25}
                      />
                    </div>
                  )}
                </button>

                <div className="mt-3.5 flex items-center justify-between gap-2 text-xs text-[#5C5C57]">
                  <span className="truncate">
                    {product.colorLabel} · {product.gsm}
                  </span>
                  {product.tag && (
                    <span className="shrink-0 font-medium text-[#B91C1C]">
                      {product.tag}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="mt-1 block cursor-pointer text-left"
                >
                  <h3 className="font-display text-[17px] font-semibold leading-snug text-[#111110] group-hover:underline group-hover:underline-offset-4">
                    “{product.title}”
                  </h3>
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E2E2DC] pt-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[15px] font-semibold tabular-nums text-[#111110]">
                    {formatEur(product.priceEur)}
                  </span>
                  {product.compareAtEur && (
                    <span className="font-mono text-xs tabular-nums text-[#5C5C57] line-through">
                      {formatEur(product.compareAtEur)}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onAddToCart(product, "L", 1)}
                  className="cursor-pointer whitespace-nowrap rounded-md border border-[#111110] bg-white px-3.5 py-2 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#111110] hover:text-white"
                >
                  Aggiungi (L)
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Quiet Conversion & Launch Blueprint Section (max 3 sections total) */}
      <section className="grid grid-cols-1 gap-8 border-t border-[#E2E2DC] pt-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111110]">
            02. Come convertire da subito
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5C5C57]">
            Struttura essenziale pensata per far acquistare da mobile in meno di
            20 secondi: nessun menu dispersivo, bundle automatico -€10 ogni 2
            magliette e foto candid reali in griglia alternata.
          </p>
        </div>

        <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC] lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4 py-4">
            <div>
              <h3 className="text-sm font-semibold text-[#111110]">
                1. Pubblica i primi 3 Reels dei Bestsellers
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
                ‘hot and friendly’, ‘someone’s therapist’ e ‘she trusts me’ —
                caption corta in inglese, fascia 19:30–22:30.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateToViral}
              className="shrink-0 cursor-pointer whitespace-nowrap text-xs font-semibold text-[#111110] underline underline-offset-4 hover:opacity-70"
            >
              Apri Reels
            </button>
          </div>

          <div className="flex items-baseline justify-between gap-4 py-4">
            <div>
              <h3 className="text-sm font-semibold text-[#111110]">
                2. Carica tutte le {products.length} maglie su Fourthwall (€26 / $25.99)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
                Usa la scheda Upload rapido con i PNG trasparenti 3600×4800 e le
                foto candid pronte: IVA europea gestita e zero costi fissi.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateToSetup}
              className="shrink-0 cursor-pointer whitespace-nowrap text-xs font-semibold text-[#111110] underline underline-offset-4 hover:opacity-70"
            >
              Apri Upload Kit
            </button>
          </div>

          <div className="py-4">
            <h3 className="text-sm font-semibold text-[#111110]">
              3. Cattura i commenti con link automatico in DM
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
              Chi scrive CASH, PATTERN o LINK nei commenti riceve in 2 secondi
              il link diretto al prodotto tramite ManyChat gratuito (conversione
              3× rispetto al solo ‘link in bio’).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
