import React, { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { CATEGORY_LABELS, FONT_STYLES } from "../data/brandData";
import type {
  FontStyleId,
  PhraseCategory,
  PhraseItem,
  TeeColorId,
} from "../types";

interface GeneratorModalProps {
  open: boolean;
  nextIndexNumber: number;
  onClose: () => void;
  onAddPhrases: (items: PhraseItem[]) => void;
}

type LangMode = "en" | "mix" | "it";

export const GeneratorModal: React.FC<GeneratorModalProps> = ({
  open,
  nextIndexNumber,
  onClose,
  onAddPhrases,
}) => {
  const [count, setCount] = useState(10);
  const [language, setLanguage] = useState<LangMode>("en");
  const [category, setCategory] = useState<"tutte" | PhraseCategory>("tutte");
  const [theme, setTheme] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "phrases",
          count,
          language,
          category,
          theme,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Generazione non riuscita.");
      }

      const rawList = Array.isArray(data.phrases) ? data.phrases : [];
      if (rawList.length === 0) {
        throw new Error("Nessuna frase ricevuta. Riprova tra qualche secondo.");
      }

      const now = Date.now();
      const mapped: PhraseItem[] = rawList.map(
        (
          entry: {
            text?: string;
            shirtText?: string;
            category?: PhraseCategory;
            language?: "en" | "it";
            fontId?: FontStyleId;
            recommendedTee?: TeeColorId;
            caption?: string;
            hashtags?: string[];
            aiMockupPrompt?: string;
          },
          idx: number
        ) => {
          const validFont: FontStyleId =
            entry.fontId && FONT_STYLES[entry.fontId]
              ? entry.fontId
              : "garamond_soft";
          const validTee: TeeColorId =
            entry.recommendedTee &&
            ["white", "black", "cream", "heather"].includes(entry.recommendedTee)
              ? entry.recommendedTee
              : idx % 2 === 0
              ? "white"
              : "black";
          const validCat: PhraseCategory =
            entry.category && entry.category in CATEGORY_LABELS
              ? entry.category
              : "bellezza_sofferenza";

          return {
            id: `gen-${now}-${idx}`,
            indexNumber: nextIndexNumber + idx,
            text: (entry.text || "").trim(),
            shirtText: (entry.shirtText || entry.text || "").trim(),
            category: validCat,
            language: entry.language === "it" ? "it" : "en",
            isTopPick: false,
            fontId: validFont,
            fontStyleNote: FONT_STYLES[validFont].canvaMatch,
            recommendedTee: validTee,
            inkStyle: "ink",
            caption: (entry.caption || "nuovo drop.").trim(),
            hashtags: Array.isArray(entry.hashtags)
              ? entry.hashtags
              : ["#coldfax", "#seriftee", "#backprint"],
            aiMockupPrompt:
              typeof entry.aiMockupPrompt === "string"
                ? entry.aiMockupPrompt.trim()
                : undefined,
            isCustom: true,
          };
        }
      );

      onAddPhrases(mapped.filter((m) => m.text.length > 0));
      setTheme("");
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Errore imprevisto durante la generazione."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Genera nuove frasi softcrisis"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] rounded-md border border-[#E2E2DC] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E2DC] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#111110]">
            Genera nuove frasi · @cold.fax
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi finestra"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] text-[#111110] hover:bg-[#F7F7F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <p className="text-sm leading-relaxed text-[#5C5C57]">
            Genera nuove frasi identiche al tono secco e deadpan di @dumbbfax,
            complete di styling serif bianco/nero, caption corta e prompt mockup
            pronto per ChatGPT.
          </p>

          <div>
            <span className="text-xs font-semibold text-[#111110]">
              Quantità
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[10, 20, 40].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCount(n)}
                  className={`cursor-pointer whitespace-nowrap rounded-md border px-3 py-2 text-xs font-semibold tabular-nums transition-colors ${
                    count === n
                      ? "border-[#111110] bg-[#111110] text-white"
                      : "border-[#E2E2DC] bg-white text-[#111110] hover:bg-[#F7F7F5]"
                  }`}
                >
                  {n} frasi
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-[#111110]">
              Lingua sulla maglietta
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { id: "en" as const, label: "Inglese" },
                { id: "mix" as const, label: "Mix EN/IT" },
                { id: "it" as const, label: "Italiano" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                    language === opt.id
                      ? "border-[#111110] bg-[#111110] text-white"
                      : "border-[#E2E2DC] bg-white text-[#111110] hover:bg-[#F7F7F5]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="gen-category"
              className="text-xs font-semibold text-[#111110]"
            >
              Mood principale
            </label>
            <select
              id="gen-category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as "tutte" | PhraseCategory)
              }
              className="mt-2 w-full rounded-md border border-[#E2E2DC] bg-[#F7F7F5] px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
            >
              <option value="tutte">Tutte (mix bilanciato)</option>
              {(Object.keys(CATEGORY_LABELS) as PhraseCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="gen-theme"
              className="text-xs font-semibold text-[#111110]"
            >
              Direzione extra (opzionale)
            </label>
            <input
              id="gen-theme"
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="es. notti a Milano, gallerie d'arte, ex che scrivono..."
              className="mt-2 w-full rounded-md border border-[#E2E2DC] bg-[#F7F7F5] px-3 py-2.5 text-sm text-[#111110] placeholder:text-[#8A8A84] focus:border-[#111110] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-md border border-[#B91C1C]/30 bg-[#B91C1C]/5 px-3 py-2.5 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E2DC] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="cursor-pointer whitespace-nowrap rounded-md border border-[#E2E2DC] px-4 py-2 text-xs font-medium text-[#111110] hover:bg-[#F7F7F5]"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#111110] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {loading ? "Scrivo il batch..." : `Genera ${count} frasi`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
