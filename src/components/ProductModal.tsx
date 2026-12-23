import React, { useState } from "react";
import { Check, Copy, Download, Ruler, Shirt, X } from "lucide-react";
import {
  AVAILABLE_SIZES,
  BUNDLE_DISCOUNT_EUR,
  FREE_SHIPPING_THRESHOLD_EUR,
  SIZE_GUIDE_ROWS,
  formatEur,
} from "../data/storeData";
import type { StoreProduct, StoreSize } from "../types";
import { downloadVerifiedImage } from "../utils/exportCanvas";

interface ProductModalProps {
  product: StoreProduct | null;
  onClose: () => void;
  onAddToCart: (product: StoreProduct, size: StoreSize, quantity: number) => void;
  onCopy: (text: string, label: string) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onCopy,
}) => {
  const [selectedSize, setSelectedSize] = useState<StoreSize>("L");
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showViralKit, setShowViralKit] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  if (!product) return null;

  const bundleUnitPrice = product.priceEur - BUNDLE_DISCOUNT_EUR / 2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-[960px] overflow-y-auto rounded-md border border-[#E2E2DC] bg-[#F7F7F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi scheda prodotto"
          className="sticky top-4 float-right mr-4 mt-4 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] bg-[#F7F7F5] text-[#111110] transition-colors hover:bg-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="clear-both -mt-12 grid grid-cols-1 md:grid-cols-12">
          {/* Left: Product Image */}
          <div className="bg-[#EAEAE5] md:col-span-6">
            {!imgFailed ? (
              <img
                src={product.image}
                alt={`Maglietta cold.fax: ${product.title}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="aspect-[3/4] h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex aspect-[3/4] h-full w-full items-center justify-center bg-[#232426] p-8 text-center">
                <Shirt className="h-12 w-12 text-neutral-500" strokeWidth={1.25} />
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 md:col-span-6">
            <div className="space-y-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#5C5C57]">
                  <span>{product.colorLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{product.gsm}</span>
                  <span aria-hidden="true">·</span>
                  <span>{product.fit}</span>
                </div>
                <h2
                  id="pdp-title"
                  className="font-display mt-2 text-2xl font-semibold leading-tight tracking-tight text-[#111110] sm:text-3xl"
                >
                  “{product.title}”
                </h2>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[#111110]">
                    {formatEur(product.priceEur)}
                  </span>
                  {product.compareAtEur && (
                    <span className="font-mono text-sm tabular-nums text-[#5C5C57] line-through">
                      {formatEur(product.compareAtEur)}
                    </span>
                  )}
                  <span className="text-xs text-[#5C5C57]">
                    IVA inclusa · Stampa retro
                  </span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#5C5C57]">
                {product.description}
              </p>

              {/* Size selector */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111110]">
                    Taglia · {selectedSize}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((v) => !v)}
                    className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs text-[#5C5C57] underline underline-offset-4 hover:text-[#111110]"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    Guida taglie
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  {AVAILABLE_SIZES.map((sz) => {
                    const active = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`h-11 cursor-pointer rounded-md border text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#111110] bg-[#111110] text-white"
                            : "border-[#E2E2DC] bg-white text-[#111110] hover:border-[#111110]"
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                {showSizeGuide && (
                  <div className="mt-3 overflow-hidden rounded-md border border-[#E2E2DC] bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E2DC] bg-[#F7F7F5] text-[#5C5C57]">
                        <tr>
                          <th className="px-3 py-2 font-medium">Taglia</th>
                          <th className="px-3 py-2 font-medium">Petto</th>
                          <th className="px-3 py-2 font-medium">Lungh.</th>
                          <th className="px-3 py-2 font-medium">Consiglio</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E2DC] tabular-nums">
                        {SIZE_GUIDE_ROWS.map((row) => (
                          <tr key={row.size}>
                            <td className="px-3 py-2 font-semibold text-[#111110]">
                              {row.size}
                            </td>
                            <td className="px-3 py-2 text-[#5C5C57]">
                              {row.chestCm} cm
                            </td>
                            <td className="px-3 py-2 text-[#5C5C57]">
                              {row.lengthCm} cm
                            </td>
                            <td className="px-3 py-2 text-[#5C5C57]">
                              {row.fitNote}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Bundle upsell + Primary Buy CTAs */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, selectedSize, 1);
                    onClose();
                  }}
                  className="h-12 w-full cursor-pointer rounded-md bg-[#111110] px-5 text-sm font-semibold text-[#F7F7F5] transition-colors hover:bg-[#2A2A27]"
                >
                  Aggiungi al carrello — {formatEur(product.priceEur)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, selectedSize, 2);
                    onClose();
                  }}
                  className="h-11 w-full cursor-pointer rounded-md border border-[#111110] bg-white px-5 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#EFEFEC]"
                >
                  Prendi 2 e risparmi {formatEur(BUNDLE_DISCOUNT_EUR)} (
                  {formatEur(bundleUnitPrice)} l’una)
                </button>
              </div>

              {/* Clean trust list */}
              <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC] text-xs text-[#5C5C57]">
                <div className="flex items-center gap-2 py-2.5">
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#111110]" />
                  <span>
                    Spedizione gratuita sopra{" "}
                    {formatEur(FREE_SHIPPING_THRESHOLD_EUR)} · consegna UE 3–5 gg
                  </span>
                </div>
                <div className="flex items-center gap-2 py-2.5">
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#111110]" />
                  <span>
                    Stampa DTG opaca fissata nel cotone (zero effetto plastica)
                  </span>
                </div>
                <div className="flex items-center gap-2 py-2.5">
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#111110]" />
                  <span>Cambio taglia o reso entro 14 giorni dalla consegna</span>
                </div>
              </div>

              {/* Owner Viral Post Kit (collapsible) */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowViralKit((v) => !v)}
                  className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-[#111110] underline underline-offset-4 hover:opacity-75"
                >
                  <span>
                    {showViralKit
                      ? "Nascondi kit post virale"
                      : "Apri kit post virale per pubblicare questa tee"}
                  </span>
                </button>

                {showViralKit && (
                  <div className="mt-3 space-y-3 rounded-md border border-[#E2E2DC] bg-white p-4 text-xs">
                    <div>
                      <span className="font-semibold text-[#111110]">
                        Hook 1° secondo:
                      </span>{" "}
                      <span className="text-[#5C5C57]">{product.viralHook}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#111110]">
                        Perché va virale:
                      </span>{" "}
                      <span className="text-[#5C5C57]">{product.viralWhy}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#111110]">
                        Orario · Audio:
                      </span>{" "}
                      <span className="text-[#5C5C57]">
                        {product.bestTime} · {product.audioVibe}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#111110]">
                        Caption pronta:
                      </span>{" "}
                      <span className="text-[#111110]">{product.caption}</span>
                    </div>
                    <div className="font-mono text-[11px] leading-relaxed text-[#5C5C57]">
                      {product.hashtags.join(" ")}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          downloadVerifiedImage(
                            product.image,
                            `coldfax-${product.slug}`,
                            "png"
                          )
                            .then(() => onCopy("", "Foto PNG verificata scaricata"))
                            .catch(() => onCopy("", "Errore download foto"))
                        }
                        className="flex cursor-pointer items-center gap-1.5 rounded-md bg-[#111110] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2A2A27]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Scarica PNG
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadVerifiedImage(
                            product.image,
                            `coldfax-${product.slug}`,
                            "jpeg"
                          )
                            .then(() => onCopy("", "Foto JPG verificata scaricata"))
                            .catch(() => onCopy("", "Errore download foto"))
                        }
                        className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E2E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        JPG
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onCopy(
                            `${product.caption}\n\n${product.ctaComment}\n\n${product.hashtags.join(" ")}`,
                            "Caption + CTA + hashtag copiati"
                          )
                        }
                        className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E2E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copia post completo
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
