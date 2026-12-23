import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, FileSpreadsheet, Shirt } from "lucide-react";
import { AVAILABLE_SIZES, formatEur } from "../data/storeData";
import type { StoreProduct } from "../types";
import {
  PRODUCT_PRINT_SPECS,
  downloadProductPrintPng,
  downloadVerifiedImage,
  renderPrintSpecToCanvas,
  type PrintCanvasMode,
  type PrintSpec,
} from "../utils/exportCanvas";

interface FourthwallUploadViewProps {
  products: StoreProduct[];
  uploadedIds: string[];
  onToggleUploaded: (id: string) => void;
  onCopy: (text: string, label: string) => void;
}

function getFallbackSpec(product: StoreProduct): PrintSpec {
  const isDark = product.color === "black";
  return {
    lines: product.shirtText.split("\n"),
    fontFamily: '"PT Serif", "Times New Roman", Georgia, serif',
    fontWeight: 700,
    fontStyle: "normal",
    align: "center",
    scaleX: 0.88,
    lineHeight: 0.96,
    inkHex: isDark ? "#EFECE4" : "#141413",
    letterSpacingEm: -0.015,
    artboardWidthRatio: 0.86,
    artboardTopRatio: 0.18,
    previewBg: isDark ? "#1E1F21" : "#F3F2EE",
    physicalGuide: "Larghezza ~26 cm · posizionata sulle scapole",
  };
}

/**
 * Live WYSIWYG preview rendered with the exact same canvas pipeline as the
 * downloaded 3000px transparent PNG print file.
 */
const PrintFilePreview: React.FC<{
  spec: PrintSpec;
  label: string;
  mode: PrintCanvasMode;
}> = ({ spec, label, mode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    const draw = () => {
      if (!active || !canvasRef.current) return;
      renderPrintSpecToCanvas(canvasRef.current, spec, 600, mode);
    };
    draw();
    Promise.all([
      document.fonts?.load?.(`${spec.fontStyle} ${spec.fontWeight} 60px "PT Serif"`),
      document.fonts?.ready,
    ])
      .then(draw)
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [spec, mode]);

  return (
    <div
      className="relative flex aspect-[3/4] w-full flex-col items-center justify-center overflow-hidden rounded-sm border border-[#E2E2DC]"
      style={{ backgroundColor: spec.previewBg }}
    >
      {/* Subtle dashed POD print-zone border when previewing full artboard */}
      {mode === "artboard" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-[2px] border border-dashed"
          style={{
            borderColor:
              spec.previewBg.startsWith("#1") || spec.previewBg.startsWith("#2")
                ? "rgba(255,255,255,0.2)"
                : "rgba(17,17,16,0.18)",
          }}
        />
      )}
      <canvas
        ref={canvasRef}
        aria-label={`Anteprima stampa: ${label}`}
        className={
          mode === "artboard"
            ? "h-full w-full object-contain"
            : "max-h-full w-full object-contain p-3"
        }
      />
    </div>
  );
};

function buildSeoTags(product: StoreProduct): string {
  const base = [
    "coldfax",
    product.color === "black" ? "maglietta nera" : "maglietta bianca",
    "back print tee",
    "oversize",
    "heavyweight",
    "serif tee",
    "streetwear",
  ];
  const cleanTags = product.hashtags.map((h) => h.replace(/^#/, ""));
  return Array.from(new Set([...base, ...cleanTags])).slice(0, 10).join(", ");
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, " ");
  return `"${normalized.replace(/"/g, '""')}"`;
}

export const FourthwallUploadView: React.FC<FourthwallUploadViewProps> = ({
  products,
  uploadedIds,
  onToggleUploaded,
  onCopy,
}) => {
  const [filterColor, setFilterColor] = useState<"tutti" | "black" | "white">(
    "tutti"
  );
  const [exportMode, setExportMode] = useState<PrintCanvasMode>("artboard");
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [exportingAll, setExportingAll] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleProducts = useMemo(() => {
    if (filterColor === "tutti") return products;
    return products.filter((p) => p.color === filterColor);
  }, [products, filterColor]);

  const uploadedCount = useMemo(
    () => products.filter((p) => uploadedIds.includes(p.id)).length,
    [products, uploadedIds]
  );

  const handleDownloadPrintPng = async (product: StoreProduct) => {
    setExportingId(product.id);
    try {
      await downloadProductPrintPng(
        product.id,
        getFallbackSpec(product),
        `coldfax-${product.slug}`,
        exportMode
      );
      onCopy(
        "",
        exportMode === "artboard"
          ? `PNG Artboard 3600×4800 scaricato: ${product.title}`
          : `PNG ritaglio stretto scaricato: ${product.title}`
      );
    } catch {
      onCopy("", "Errore esportazione PNG, riprova.");
    } finally {
      setExportingId(null);
    }
  };

  const handleDownloadAllPngs = async () => {
    if (exportingAll) return;
    setExportingAll(true);
    try {
      for (const product of products) {
        await downloadProductPrintPng(
          product.id,
          getFallbackSpec(product),
          `coldfax-${product.slug}`,
          exportMode
        );
        await new Promise((r) => setTimeout(r, 250));
      }
      onCopy(
        "",
        `Tutti i ${products.length} PNG (${exportMode === "artboard" ? "3600×4800" : "ritaglio stretto"}) scaricati`
      );
    } catch {
      onCopy("", "Errore download multiplo PNG, riprova.");
    } finally {
      setExportingAll(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      "ID",
      "Collezione",
      "Titolo",
      "Testo Stampa Retro",
      "Colore",
      "Taglie",
      "Prezzo EUR",
      "Prezzo Barrato EUR",
      "Grammatura",
      "Fit",
      "Descrizione",
      "Tag SEO",
      "Caption IG/TikTok",
      "Hashtag",
      "CTA Commenti",
      "Orario Post",
    ];

    const rows = products.map((p) => [
      p.id,
      "Bestsellers",
      p.title,
      p.shirtText,
      p.colorLabel,
      AVAILABLE_SIZES.join(" / "),
      p.priceEur.toFixed(2),
      p.compareAtEur ? p.compareAtEur.toFixed(2) : "",
      p.gsm,
      p.fit,
      p.description,
      buildSeoTags(p),
      p.caption,
      p.hashtags.join(" "),
      p.ctaComment,
      p.bestTime,
    ]);

    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(","))
        .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "coldfax-catalogo-fourthwall.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onCopy("", `CSV catalogo (${products.length} prodotti) scaricato`);
  };

  const handleCopyAllTextKit = () => {
    const text = products
      .map(
        (p, i) =>
          `${i + 1}. ${p.title}\nPrezzo: ${formatEur(p.priceEur)} | Colore: ${p.colorLabel} | Taglie: ${AVAILABLE_SIZES.join(", ")}\nDescrizione: ${p.description}\nTag: ${buildSeoTags(p)}\nCaption IG: ${p.caption}\nCTA: ${p.ctaComment}\nHashtag: ${p.hashtags.join(" ")}`
      )
      .join("\n\n---\n\n");
    onCopy(text, `Scheda completa di ${products.length} prodotti copiata`);
  };

  const handleCopyProductBlock = (p: StoreProduct) => {
    const block = [
      `Titolo: ${p.title}`,
      `Prezzo: ${formatEur(p.priceEur)}${p.compareAtEur ? ` (barrato ${formatEur(p.compareAtEur)})` : ""}`,
      `Colore: ${p.colorLabel}`,
      `Taglie: ${AVAILABLE_SIZES.join(", ")}`,
      `Descrizione: ${p.description}`,
      `Tag: ${buildSeoTags(p)}`,
    ].join("\n");
    onCopy(block, `Scheda "${p.title}" copiata`);
  };

  return (
    <section className="space-y-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E2E2DC] pb-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl">
            Upload rapido Fourthwall · cold.fax
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C5C57] sm:text-base">
            Ogni file di stampa è ricalibrato sulla foto originale (stesso peso
            serif <strong>PT Serif 700</strong>, allineamento, proporzione
            compressa, tonalità inchiostro e ritaglio pieno a{" "}
            <strong>3000px</strong>). Qui sotto vedi in anteprima reale sia la
            foto che il file trasparente esatto che scarichi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={exportingAll}
            onClick={handleDownloadAllPngs}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingAll
              ? `Download (${products.length})…`
              : `Scarica tutti i PNG (${products.length})`}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#111110] bg-white px-4 py-2.5 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#111110] hover:text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Esporta CSV ({products.length})
          </button>
          <button
            type="button"
            onClick={handleCopyAllTextKit}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-4 py-2.5 text-xs font-medium text-[#111110] transition-colors hover:border-[#111110]"
          >
            <Copy className="h-3.5 w-3.5" />
            Copia tutto
          </button>
        </div>
      </div>

      {/* 3-step Fourthwall Guide + Live Progress */}
      <div className="grid grid-cols-1 gap-6 border-b border-[#E2E2DC] pb-8 md:grid-cols-4">
        <div>
          <div className="text-xs font-semibold text-[#111110]">
            01. Apri Fourthwall
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
            Piano gratuito (0% commissione POD). Imposta brand name{" "}
            <strong className="text-[#111110]">ColdFax</strong> e valuta EUR.
          </p>
        </div>
        <div>
          <div className="text-xs font-semibold text-[#111110]">
            02. Base Heavyweight
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
            Scegli t-shirt unisex pesante (nero/bianco) con stampa{" "}
            <strong className="text-[#111110]">solo sul retro (Back)</strong>.
          </p>
        </div>
        <div>
          <div className="text-xs font-semibold text-[#111110]">
            03. Carica PNG + Foto
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
            Il PNG è già ritagliato stretto a 3000px: allargalo sulla schiena e
            usa la foto candid come copertina.
          </p>
        </div>
        <div className="flex flex-col justify-center rounded-md border border-[#E2E2DC] bg-white px-4 py-3">
          <div className="text-xs text-[#5C5C57]">Prodotti caricati</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111110]">
            {uploadedCount} / {products.length}
          </div>
        </div>
      </div>

      {/* Filter Bar + Artboard Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-md bg-[#EFEFEC] p-1">
          {(
            [
              { id: "tutti", label: `Bestsellers (${products.length})` },
              { id: "black", label: "Nere (3)" },
              { id: "white", label: "Bianche (3)" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterColor(tab.id)}
              className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                filterColor === tab.id
                  ? "bg-white text-[#111110] shadow-xs"
                  : "text-[#5C5C57] hover:text-[#111110]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 rounded-md bg-[#EFEFEC] p-1">
          <button
            type="button"
            onClick={() => setExportMode("artboard")}
            className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              exportMode === "artboard"
                ? "bg-white text-[#111110] shadow-xs"
                : "text-[#5C5C57] hover:text-[#111110]"
            }`}
          >
            Artboard POD 3600×4800
          </button>
          <button
            type="button"
            onClick={() => setExportMode("tight")}
            className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              exportMode === "tight"
                ? "bg-white text-[#111110] shadow-xs"
                : "text-[#5C5C57] hover:text-[#111110]"
            }`}
          >
            Ritaglio stretto
          </button>
        </div>
      </div>

      {/* Ready-to-upload Product Cards with Side-by-Side Comparison */}
      <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
        {visibleProducts.map((product, idx) => {
          const isUploaded = uploadedIds.includes(product.id);
          const isExporting = exportingId === product.id;
          const seoTags = buildSeoTags(product);
          const spec = PRODUCT_PRINT_SPECS[product.id] ?? getFallbackSpec(product);

          return (
            <article
              key={product.id}
              className={`grid grid-cols-1 gap-6 py-7 transition-colors lg:grid-cols-12 ${
                isUploaded ? "opacity-75" : ""
              }`}
            >
              {/* Side-by-side Photo + Exact Print File Preview */}
              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                <div className="space-y-1.5">
                  <div className="overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#EAEAE5]">
                    {!failedImages[product.id] ? (
                      <img
                        src={product.image}
                        alt={`Foto riferimento cold.fax: ${product.title}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [product.id]: true,
                          }))
                        }
                        className="aspect-[3/4] w-full object-cover object-center"
                      />
                    ) : (
                      <div className="flex aspect-[3/4] w-full items-center justify-center bg-[#232426]">
                        <Shirt
                          className="h-8 w-8 text-neutral-500"
                          strokeWidth={1.25}
                        />
                      </div>
                    )}
                  </div>
                  <div className="text-center text-[11px] text-[#5C5C57]">
                    Foto riferimento
                  </div>
                </div>

                <div className="space-y-1.5">
                  <PrintFilePreview
                    spec={spec}
                    label={product.title}
                    mode={exportMode}
                  />
                  <div className="text-center text-[11px] text-[#5C5C57]">
                    {exportMode === "artboard"
                      ? spec.physicalGuide || "Area stampa 12×16\" pre-posizionata"
                      : "Solo scritta ritagliata stretta"}
                  </div>
                </div>
              </div>

              {/* Copy-paste fields */}
              <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5C57]">
                        <span className="font-mono font-semibold tabular-nums text-[#111110]">
                          #{String(idx + 1).padStart(2, "0")}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{product.colorLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {spec.fontStyle === "italic"
                            ? "Bold Italic"
                            : "Bold"}
                          {spec.align === "left" ? " · Sinistra" : " · Centrato"}
                          {spec.matchLineWidths ? " · Blocco pieno" : ""}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold tabular-nums text-[#111110]">
                          {formatEur(product.priceEur)}
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-xl font-semibold text-[#111110]">
                        {product.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleUploaded(product.id)}
                      className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isUploaded
                          ? "border-[#111110] bg-[#111110] text-white"
                          : "border-[#E2E2DC] bg-white text-[#111110] hover:border-[#111110]"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isUploaded ? "Caricato" : "Segna caricato"}
                    </button>
                  </div>

                  {/* Individual copyable rows */}
                  <div className="grid grid-cols-1 gap-3 rounded-md border border-[#E2E2DC] bg-white p-4 text-xs sm:grid-cols-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111110]">
                          Titolo prodotto
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onCopy(product.title, "Titolo copiato")
                          }
                          className="cursor-pointer font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                        >
                          Copia
                        </button>
                      </div>
                      <p className="text-[#5C5C57]">{product.title}</p>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111110]">
                          Prezzo & Varianti
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onCopy(
                              `${product.priceEur.toFixed(2)}`,
                              "Prezzo copiato"
                            )
                          }
                          className="cursor-pointer font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                        >
                          Copia
                        </button>
                      </div>
                      <p className="font-mono tabular-nums text-[#5C5C57]">
                        {formatEur(product.priceEur)}
                        {product.compareAtEur
                          ? ` (barrato ${formatEur(product.compareAtEur)})`
                          : ""}{" "}
                        · {AVAILABLE_SIZES.join(", ")}
                      </p>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111110]">
                          Descrizione store
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onCopy(product.description, "Descrizione copiata")
                          }
                          className="cursor-pointer font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                        >
                          Copia
                        </button>
                      </div>
                      <p className="leading-relaxed text-[#5C5C57]">
                        {product.description}
                      </p>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111110]">
                          Tag SEO
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopy(seoTags, "Tag SEO copiati")}
                          className="cursor-pointer font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                        >
                          Copia
                        </button>
                      </div>
                      <p className="font-mono text-[11px] leading-relaxed text-[#5C5C57]">
                        {seoTags}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary Actions: Download Faithful Print PNG + Download Store Photo + Copy Block */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleDownloadPrintPng(product)}
                    className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27] disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isExporting
                      ? "Esportazione..."
                      : exportMode === "artboard"
                      ? "Scarica PNG Artboard (3600×4800)"
                      : "Scarica PNG ritagliato"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadVerifiedImage(
                        product.image,
                        `coldfax-${product.slug}-foto`,
                        "png"
                      )
                        .then(() =>
                          onCopy("", "Foto store PNG verificata scaricata")
                        )
                        .catch(() =>
                          onCopy("", "Errore esportazione foto PNG, riprova.")
                        )
                    }
                    className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#111110] bg-white px-4 py-2 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#F7F7F5]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Foto store (.png)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadVerifiedImage(
                        product.image,
                        `coldfax-${product.slug}-foto`,
                        "jpeg"
                      )
                        .then(() =>
                          onCopy("", "Foto store JPG verificata scaricata")
                        )
                        .catch(() =>
                          onCopy("", "Errore esportazione foto JPG, riprova.")
                        )
                    }
                    className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-3.5 py-2 text-xs font-medium text-[#111110] transition-colors hover:border-[#111110]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    .jpg
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyProductBlock(product)}
                    className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-4 py-2 text-xs font-medium text-[#111110] transition-colors hover:border-[#111110]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copia blocco
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
