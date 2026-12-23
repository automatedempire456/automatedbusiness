import React, { useState } from "react";
import { ArrowUpRight, Copy } from "lucide-react";
import {
  BIO_OPTIONS,
  INITIAL_PHRASES,
  LINK_TREE_STRUCTURE,
} from "../data/brandData";
import { TeeMockup } from "./TeeMockup";

interface BioLinkViewProps {
  onCopy: (text: string, label: string) => void;
}

export const BioLinkView: React.FC<BioLinkViewProps> = ({ onCopy }) => {
  const [selectedBioId, setSelectedBioId] = useState(BIO_OPTIONS[0].id);
  const [handle, setHandle] = useState("cold.fax");
  const [displayName, setDisplayName] = useState("Cold Fax | Wear Your Thoughts");

  const activeBio =
    BIO_OPTIONS.find((b) => b.id === selectedBioId) ?? BIO_OPTIONS[0];

  const fullBioString = activeBio.bioLines.join("\n");

  // 3x3 alternating black / white grid with spotless generated photos first
  const gridItems = INITIAL_PHRASES.filter((p) => !p.generatedImageNote)
    .slice(0, 9)
    .map((item, idx) => ({
      ...item,
      gridColor: idx % 2 === 0 ? ("black" as const) : ("white" as const),
    }));

  return (
    <section className="space-y-12">
      <div className="max-w-2xl border-b border-[#E2E2DC] pb-8">
        <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl">
          Profilo Instagram, Bio & Griglia 3×3
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5C5C57] sm:text-base">
          Replica precisa del format di riferimento: foto profilo nera con scritta
          corsiva bianca, nome indicizzabile, 0 seguiti, bio secca da 4 righe e
          griglia scacchiera nera/bianca con crop stretto sulla schiena.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left: Bio Options & Reference Rules */}
        <div className="space-y-8 lg:col-span-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#111110]">
                Handle Instagram
              </span>
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value.replace(/^@/, ""))}
                className="mt-1.5 w-full rounded-md border border-[#E2E2DC] bg-white px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#111110]">
                Nome profilo
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E2E2DC] bg-white px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
              />
            </label>
          </div>

          <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
            {BIO_OPTIONS.map((opt) => {
              const selected = opt.id === selectedBioId;
              return (
                <div
                  key={opt.id}
                  onClick={() => setSelectedBioId(opt.id)}
                  className={`cursor-pointer py-5 transition-colors ${
                    selected ? "bg-white px-5 -mx-5" : "hover:bg-white/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#111110]">
                        <span>{opt.label}</span>
                        {selected && (
                          <span className="text-[#B91C1C]">· Attiva</span>
                        )}
                      </div>
                      <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#111110]">
                        {opt.bioLines.join("\n")}
                      </pre>
                      <p className="mt-2 text-xs text-[#5C5C57]">{opt.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCopy(opt.bioLines.join("\n"), "Bio copiata");
                      }}
                      className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copia
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4 visual rules extracted from screenshot */}
          <div className="border-t border-[#E2E2DC] pt-6">
            <h3 className="font-display text-lg font-semibold text-[#111110]">
              Regole visive esatte del format
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#5C5C57]">
              <li>
                <strong className="text-[#111110]">1. Crop strettissimo:</strong>{" "}
                dalla nuca a metà schiena. La maglietta occupa l’85% della foto
                (mai figura intera da lontano).
              </li>
              <li>
                <strong className="text-[#111110]">2. Foto rubata da smartphone:</strong>{" "}
                sfondo reale sfocato (strada, sedia bar, parco, locale serale),
                zero sfondi studio patinati.
              </li>
              <li>
                <strong className="text-[#111110]">3. Serif grande & centrato:</strong>{" "}
                Times New Roman Bold / Playfair Bold largo quasi quanto le
                spalle con interlinea stretta.
              </li>
              <li>
                <strong className="text-[#111110]">4. Scacchiera fissa:</strong>{" "}
                alterna sempre un post nero e uno bianco per creare ritmo visivo
                immediato appena si apre il profilo.
              </li>
            </ul>
          </div>

          {/* Link in Bio Blueprint */}
          <div>
            <h3 className="font-display text-lg font-semibold text-[#111110]">
              Link in bio (struttura minima)
            </h3>
            <div className="mt-3 divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
              {LINK_TREE_STRUCTURE.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#111110]">
                      {item.title}
                    </div>
                    <div className="truncate text-xs text-[#5C5C57]">
                      {item.urlPlaceholder}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopy(item.title, "Titolo pulsante copiato")}
                    className="shrink-0 cursor-pointer whitespace-nowrap text-xs font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                  >
                    Copia
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Exact Dark-Mode IG Profile & 3x3 Checkerboard Preview */}
        <div className="lg:col-span-6">
          <div className="mx-auto max-w-[400px] overflow-hidden rounded-2xl border border-[#2A2A28] bg-[#0B0B0C] text-[#F5F5F4] shadow-xl">
            {/* Header */}
            <div className="p-5 pb-4">
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span className="font-semibold text-white">
                  {handle || "cold.fax"}
                </span>
                <span>Anteprima live griglia</span>
              </div>

              <div className="mt-4 flex items-center gap-5">
                <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-full border border-neutral-800 bg-black font-serif text-[17px] font-semibold italic tracking-tight text-white">
                  ColdFax
                </div>
                <div className="flex-1 space-y-1">
                  <div className="text-xs font-semibold text-white">
                    {displayName || "Cold Fax | Wear Your Thoughts"}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-white">
                        115
                      </div>
                      <div className="text-[11px] text-neutral-400">posts</div>
                    </div>
                    <div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-white">
                        22.2K
                      </div>
                      <div className="text-[11px] text-neutral-400">
                        followers
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-white">
                        0
                      </div>
                      <div className="text-[11px] text-neutral-400">
                        following
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 space-y-0.5 text-[13px] leading-snug text-neutral-100">
                {fullBioString.split("\n").map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
                <div className="flex items-center gap-1 pt-1 text-xs font-medium text-[#7DA8F7]">
                  <ArrowUpRight className="h-3 w-3" />
                  coldfax.shop/collections/all
                </div>
              </div>
            </div>

            {/* 3x3 Checkerboard Grid (black / white / black...) */}
            <div className="grid grid-cols-3 gap-[2px] bg-[#0B0B0C]">
              {gridItems.map((item) => (
                <div key={item.id} className="overflow-hidden bg-neutral-900">
                  {item.generatedImage ? (
                    <img
                      src={item.generatedImage}
                      alt={item.text}
                      referrerPolicy="no-referrer"
                      className="aspect-[3/4] h-full w-full object-cover object-center"
                    />
                  ) : (
                    <TeeMockup
                      shirtText={item.shirtText}
                      teeColor={item.gridColor}
                      fontId={item.fontId}
                      inkStyle="ink"
                      framing="candid_closeup"
                      scale={0.62}
                      aspectClass="aspect-[3/4]"
                      alt={item.text}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-[#5C5C57]">
            Anteprima della griglia 3×3 di <strong>@{handle || "cold.fax"}</strong>{" "}
            costruita con il crop stretto candid e scacchiera nera/bianca.
          </p>
        </div>
      </div>
    </section>
  );
};
