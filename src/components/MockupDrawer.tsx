import React, { useEffect, useState } from "react";
import { Check, Copy, Download, RefreshCw, X } from "lucide-react";
import {
  CATEGORY_LABELS,
  FONT_STYLES,
  TEE_TEMPLATES,
} from "../data/brandData";
import type {
  FontStyleId,
  InkStyle,
  PhraseItem,
  TeeColorId,
} from "../types";
import {
  downloadMockupPreviewPng,
  downloadTransparentPrintPng,
} from "../utils/exportCanvas";
import { TeeMockup } from "./TeeMockup";

interface MockupDrawerProps {
  phrase: PhraseItem | null;
  onClose: () => void;
  onSaveUpdate: (updated: PhraseItem) => void;
  onCopy: (text: string, label: string) => void;
}

const FONT_IDS: FontStyleId[] = [
  "serif_italic",
  "condensed_bold",
  "typewriter_mono",
  "grotesque_raw",
  "garamond_soft",
];

const TEE_IDS: TeeColorId[] = ["white", "black", "cream", "heather"];

export const MockupDrawer: React.FC<MockupDrawerProps> = ({
  phrase,
  onClose,
  onSaveUpdate,
  onCopy,
}) => {
  const [shirtText, setShirtText] = useState("");
  const [teeColor, setTeeColor] = useState<TeeColorId>("white");
  const [fontId, setFontId] = useState<FontStyleId>("serif_italic");
  const [inkStyle, setInkStyle] = useState<InkStyle>("ink");
  const [scale, setScale] = useState(1);
  const [offsetY, setOffsetY] = useState(0);
  const [align, setAlign] = useState<"left" | "center">("center");
  const [framing, setFraming] = useState<"candid_closeup" | "editorial">("candid_closeup");
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [hook, setHook] = useState("");
  const [langNote, setLangNote] = useState("");
  const [fontNote, setFontNote] = useState("");
  const [aiMockupPrompt, setAiMockupPrompt] = useState("");
  const [loadingSpec, setLoadingSpec] = useState(false);
  const [specError, setSpecError] = useState("");
  const [exporting, setExporting] = useState<"png" | "mockup" | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (!phrase) return;
    setShirtText(phrase.shirtText);
    setTeeColor(phrase.recommendedTee);
    setFontId(phrase.fontId);
    setInkStyle(phrase.inkStyle);
    setScale(1);
    setOffsetY(0);
    setAlign(phrase.fontId === "typewriter_mono" ? "left" : "center");
    setCaption(phrase.caption);
    setHashtags(phrase.hashtags);
    setHook(phrase.hook ?? "");
    setLangNote(phrase.langNote ?? "");
    setFontNote(phrase.fontStyleNote);
    setAiMockupPrompt(phrase.aiMockupPrompt ?? "");
    setSpecError("");
    setSavedFlag(false);
  }, [phrase]);

  useEffect(() => {
    if (!phrase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phrase, onClose]);

  if (!phrase) return null;

  const handleGenerateDesignSpec = async () => {
    setLoadingSpec(true);
    setSpecError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "design",
          phrase: shirtText.replace(/\n+/g, " "),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Impossibile ottimizzare il design.");
      }
      const d = data.design;
      if (d) {
        if (typeof d.shirtText === "string") setShirtText(d.shirtText);
        if (d.fontId && FONT_STYLES[d.fontId as FontStyleId]) {
          setFontId(d.fontId as FontStyleId);
        }
        if (d.recommendedTee && TEE_TEMPLATES[d.recommendedTee as TeeColorId]) {
          setTeeColor(d.recommendedTee as TeeColorId);
        }
        if (d.inkStyle === "ink" || d.inkStyle === "crimson") {
          setInkStyle(d.inkStyle);
        }
        if (typeof d.fontLabel === "string") setFontNote(d.fontLabel);
        if (typeof d.caption === "string") setCaption(d.caption);
        if (Array.isArray(d.hashtags)) setHashtags(d.hashtags);
        if (typeof d.hook === "string") setHook(d.hook);
        if (typeof d.langNote === "string") setLangNote(d.langNote);
        if (typeof d.aiMockupPrompt === "string") {
          setAiMockupPrompt(d.aiMockupPrompt);
        }
      }
    } catch (err: unknown) {
      setSpecError(
        err instanceof Error ? err.message : "Errore durante l'ottimizzazione."
      );
    } finally {
      setLoadingSpec(false);
    }
  };

  const handleExportPrint = async () => {
    setExporting("png");
    try {
      await downloadTransparentPrintPng({
        shirtText,
        teeColor,
        fontId,
        inkStyle,
        scale,
        align,
        filenameBase: phrase.text,
      });
      onCopy("", "File PNG trasparente pronto per Printify/Gelato scaricato");
    } finally {
      setExporting(null);
    }
  };

  const handleExportMockup = async () => {
    setExporting("mockup");
    try {
      await downloadMockupPreviewPng({
        shirtText,
        teeColor,
        fontId,
        inkStyle,
        scale,
        offsetY,
        align,
        filenameBase: phrase.text,
      });
    } catch {
      setSpecError("Impossibile esportare il mockup al momento.");
    } finally {
      setExporting(null);
    }
  };

  const handlePersist = () => {
    onSaveUpdate({
      ...phrase,
      shirtText,
      recommendedTee: teeColor,
      fontId,
      inkStyle,
      caption,
      hashtags,
      hook: hook || undefined,
      langNote: langNote || undefined,
      fontStyleNote: fontNote,
      aiMockupPrompt: aiMockupPrompt || undefined,
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const fullPostCopy = `${caption}\n\n${hashtags.join(" ")}`.trim();

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Studio mockup maglietta"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[960px] flex-col overflow-hidden bg-[#F7F7F5] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E2DC] bg-white px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#5C5C57]">
              <span className="tabular-nums">
                #{String(phrase.indexNumber).padStart(2, "0")}
              </span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[phrase.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{phrase.language.toUpperCase()}</span>
            </div>
            <h2 className="font-display mt-0.5 truncate text-lg font-semibold text-[#111110]">
              Studio mockup e file di stampa
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi studio"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] text-[#111110] transition-colors hover:bg-[#EFEFEC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left: Live Back-Print Mockup */}
          <div className="flex flex-col border-b border-[#E2E2DC] bg-[#EFEFEC] p-6 lg:col-span-5 lg:border-r lg:border-b-0">
            <div className="mx-auto mb-3 flex w-full max-w-[360px] items-center gap-1 rounded-md bg-[#E2E2DC] p-1">
              <button
                type="button"
                onClick={() => setFraming("candid_closeup")}
                className={`flex-1 cursor-pointer whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  framing === "candid_closeup"
                    ? "bg-white text-[#111110] shadow-xs"
                    : "text-[#5C5C57] hover:text-[#111110]"
                }`}
              >
                Close-up candid
              </button>
              <button
                type="button"
                onClick={() => setFraming("editorial")}
                className={`flex-1 cursor-pointer whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  framing === "editorial"
                    ? "bg-white text-[#111110] shadow-xs"
                    : "text-[#5C5C57] hover:text-[#111110]"
                }`}
              >
                Intero
              </button>
            </div>
            <div className="mx-auto w-full max-w-[360px]">
              <TeeMockup
                shirtText={shirtText}
                teeColor={teeColor}
                fontId={fontId}
                inkStyle={inkStyle}
                scale={scale}
                offsetY={offsetY}
                align={align}
                framing={framing}
                aspectClass="aspect-[4/5]"
                className="rounded-sm border border-[#DCDCD5]"
                alt={`Mockup maglietta ${TEE_TEMPLATES[teeColor].label} con frase`}
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportPrint}
                disabled={exporting !== null}
                className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#111110] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27] disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting === "png" ? "Genero..." : "PNG Printify"}
              </button>
              <button
                type="button"
                onClick={handleExportMockup}
                disabled={exporting !== null}
                className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[#111110] bg-white px-3 py-2.5 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#F7F7F5] disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting === "mockup" ? "Esporto..." : "Mockup 3:4"}
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#5C5C57]">
              Il file PNG Printify viene scaricato a 2400×3200 px su sfondo
              trasparente, pronto da caricare sul retro su Printify o Gelato.
            </p>
          </div>

          {/* Right: Controls & Copy */}
          <div className="space-y-6 bg-white p-6 lg:col-span-7">
            {/* Print Text */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="mockup-shirt-text"
                  className="text-xs font-semibold text-[#111110]"
                >
                  Testo ottimizzato sulla schiena
                </label>
                <button
                  type="button"
                  onClick={handleGenerateDesignSpec}
                  disabled={loadingSpec}
                  className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#B91C1C] transition-opacity hover:opacity-75 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingSpec ? "animate-spin" : ""}`}
                  />
                  {loadingSpec ? "Ottimizzo..." : "Ottimizza scheda"}
                </button>
              </div>
              <textarea
                id="mockup-shirt-text"
                rows={4}
                value={shirtText}
                onChange={(e) => setShirtText(e.target.value)}
                className="mt-2 w-full rounded-md border border-[#E2E2DC] bg-[#F7F7F5] px-3 py-2.5 text-sm leading-relaxed text-[#111110] focus:border-[#111110] focus:outline-none"
              />
              {specError && (
                <p className="mt-2 text-xs text-[#B91C1C]">{specError}</p>
              )}
            </div>

            {/* Color & Ink */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <span className="text-xs font-semibold text-[#111110]">
                  Colore maglia
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {TEE_IDS.map((id) => {
                    const tpl = TEE_TEMPLATES[id];
                    const active = teeColor === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTeeColor(id)}
                        className={`flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                          active
                            ? "border-[#111110] bg-[#111110] text-white"
                            : "border-[#E2E2DC] bg-white text-[#111110] hover:bg-[#F7F7F5]"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: tpl.swatch }}
                        />
                        <span className="truncate">{tpl.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-[#111110]">
                  Inchiostro & Allineamento
                </span>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setInkStyle("ink")}
                    className={`flex-1 cursor-pointer whitespace-nowrap rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      inkStyle === "ink"
                        ? "border-[#111110] bg-[#111110] text-white"
                        : "border-[#E2E2DC] text-[#111110] hover:bg-[#F7F7F5]"
                    }`}
                  >
                    {TEE_TEMPLATES[teeColor].isDark ? "Panna" : "Nero opaco"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInkStyle("crimson")}
                    className={`flex-1 cursor-pointer whitespace-nowrap rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      inkStyle === "crimson"
                        ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                        : "border-[#E2E2DC] text-[#111110] hover:bg-[#F7F7F5]"
                    }`}
                  >
                    Rosso cupo
                  </button>
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAlign("center")}
                    className={`flex-1 cursor-pointer whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      align === "center"
                        ? "border-[#111110] bg-[#EFEFEC] text-[#111110]"
                        : "border-[#E2E2DC] text-[#5C5C57]"
                    }`}
                  >
                    Centrato
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlign("left")}
                    className={`flex-1 cursor-pointer whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      align === "left"
                        ? "border-[#111110] bg-[#EFEFEC] text-[#111110]"
                        : "border-[#E2E2DC] text-[#5C5C57]"
                    }`}
                  >
                    A sinistra
                  </button>
                </div>
              </div>
            </div>

            {/* Font Picker */}
            <div>
              <span className="text-xs font-semibold text-[#111110]">
                Font style
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {FONT_IDS.map((fid) => {
                  const active = fontId === fid;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => setFontId(fid)}
                      className={`cursor-pointer whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-[#111110] bg-[#111110] text-white"
                          : "border-[#E2E2DC] bg-white text-[#111110] hover:bg-[#F7F7F5]"
                      }`}
                    >
                      {FONT_STYLES[fid].label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-[#5C5C57]">
                {FONT_STYLES[fontId].canvaMatch} — {fontNote || FONT_STYLES[fontId].note}
              </p>
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 gap-4 border-t border-[#E2E2DC] pt-5 sm:grid-cols-2">
              <label className="block">
                <div className="flex justify-between text-xs text-[#5C5C57]">
                  <span>Scala testo</span>
                  <span className="font-mono tabular-nums text-[#111110]">
                    {Math.round(scale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.35}
                  step={0.05}
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="mt-2 w-full accent-[#111110]"
                />
              </label>
              <label className="block">
                <div className="flex justify-between text-xs text-[#5C5C57]">
                  <span>Altezza schiena</span>
                  <span className="font-mono tabular-nums text-[#111110]">
                    {offsetY > 0 ? `+${offsetY}` : offsetY}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={12}
                  step={1}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="mt-2 w-full accent-[#111110]"
                />
              </label>
            </div>

            {/* Caption & Hashtags */}
            <div className="space-y-4 border-t border-[#E2E2DC] pt-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111110]">
                    Caption virale IG / TikTok
                  </span>
                  <button
                    type="button"
                    onClick={() => onCopy(caption, "Caption copiata")}
                    className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-medium text-[#5C5C57] hover:text-[#111110]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copia caption
                  </button>
                </div>
                <p className="mt-1.5 text-sm text-[#111110]">{caption}</p>
              </div>

              {hook && (
                <div>
                  <span className="text-xs font-semibold text-[#111110]">
                    Testo hook a schermo (primi 3 sec)
                  </span>
                  <p className="mt-1 text-sm text-[#5C5C57]">{hook}</p>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111110]">
                    Hashtag set
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onCopy(fullPostCopy, "Caption + hashtag copiati")
                    }
                    className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-medium text-[#5C5C57] hover:text-[#111110]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copia tutto
                  </button>
                </div>
                <p className="mt-1.5 font-mono text-xs leading-relaxed text-[#5C5C57]">
                  {hashtags.join(" ")}
                </p>
              </div>

              {langNote && (
                <p className="border-t border-[#E2E2DC] pt-4 text-xs leading-relaxed text-[#5C5C57]">
                  <span className="font-semibold text-[#111110]">
                    Nota lingua:{" "}
                  </span>
                  {langNote}
                </p>
              )}

              {/* ChatGPT / DALL-E Prompt */}
              <div className="border-t border-[#E2E2DC] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111110]">
                    Prompt mockup AI (ChatGPT / DALL·E)
                  </span>
                  {aiMockupPrompt ? (
                    <button
                      type="button"
                      onClick={() =>
                        onCopy(aiMockupPrompt, "Prompt DALL·E copiato")
                      }
                      className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copia prompt
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGenerateDesignSpec}
                      disabled={loadingSpec}
                      className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-medium text-[#B91C1C] hover:opacity-75 disabled:opacity-50"
                    >
                      {loadingSpec ? "Genero..." : "Genera prompt AI"}
                    </button>
                  )}
                </div>
                {aiMockupPrompt ? (
                  <textarea
                    rows={5}
                    value={aiMockupPrompt}
                    onChange={(e) => setAiMockupPrompt(e.target.value)}
                    className="mt-2 w-full rounded-md border border-[#E2E2DC] bg-[#F7F7F5] px-3 py-2 font-mono text-xs leading-relaxed text-[#111110] focus:border-[#111110] focus:outline-none"
                  />
                ) : (
                  <p className="mt-1.5 text-xs text-[#5C5C57]">
                    Clicca “Genera prompt AI” o “Ottimizza scheda” in alto per
                    creare un prompt fotorealistico vista da dietro per ChatGPT
                    / DALL·E.
                  </p>
                )}
              </div>
            </div>

            {/* Footer Save Action */}
            <div className="flex items-center justify-end gap-3 border-t border-[#E2E2DC] pt-5">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer whitespace-nowrap rounded-md border border-[#E2E2DC] px-4 py-2 text-xs font-medium text-[#111110] transition-colors hover:bg-[#F7F7F5]"
              >
                Chiudi
              </button>
              <button
                type="button"
                onClick={handlePersist}
                className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27]"
              >
                {savedFlag ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Salvato
                  </>
                ) : (
                  "Salva modifiche"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
