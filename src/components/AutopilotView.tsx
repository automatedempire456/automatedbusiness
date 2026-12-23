import React, { useState } from "react";
import { Check, Copy, Download, Loader2, Trash2 } from "lucide-react";
import { AUTOMATION_GUIDES, GROWTH_ROUTINE } from "../data/autopilotData";
import { CONTENT_PLAN_14_DAYS } from "../data/brandData";
import type { AutopilotPost, ContentDay } from "../types";
import { downloadVerifiedImage } from "../utils/exportCanvas";
import { TeeMockup } from "./TeeMockup";

interface AutopilotViewProps {
  posts: AutopilotPost[];
  completedDays: number[];
  onAddPosts: (newPosts: AutopilotPost[], replaceWeekly?: boolean) => void;
  onTogglePublished: (id: string) => void;
  onDeletePost: (id: string) => void;
  onToggleDay: (day: number) => void;
  onCopy: (text: string, label: string) => void;
}

type PhaseFilter = "Tutti" | ContentDay["phase"];

export const AutopilotView: React.FC<AutopilotViewProps> = ({
  posts,
  completedDays,
  onAddPosts,
  onTogglePublished,
  onDeletePost,
  onToggleDay,
  onCopy,
}) => {
  const [theme, setTheme] = useState("");
  const [generating, setGenerating] = useState<"daily" | "weekly" | null>(null);
  const [error, setError] = useState("");
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>("Tutti");

  const handleGenerate = async (mode: "daily" | "weekly") => {
    setGenerating(mode);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, theme }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Impossibile generare i post.");
      }

      const rawPosts = Array.isArray(data.posts) ? data.posts : [];
      if (rawPosts.length === 0) {
        throw new Error("Nessun post ricevuto. Riprova tra qualche secondo.");
      }

      const stamp = Date.now();
      const mapped: AutopilotPost[] = rawPosts.map(
        (
          p: {
            dayLabel?: string;
            phrase?: string;
            shirtText?: string;
            teeColor?: "white" | "black";
            fontId?: "garamond_soft" | "serif_italic";
            caption?: string;
            aiMockupPrompt?: string;
            bestTime?: string;
            hashtags?: string[];
          },
          idx: number
        ) => ({
          id: `ap-${stamp}-${idx}`,
          dayLabel: p.dayLabel || (mode === "daily" ? "Oggi" : `Giorno ${idx + 1}`),
          phrase: (p.phrase || "").trim(),
          shirtText: (p.shirtText || p.phrase || "").trim(),
          teeColor: p.teeColor === "black" ? "black" : "white",
          fontId: p.fontId === "serif_italic" ? "serif_italic" : "garamond_soft",
          caption: (p.caption || "").trim(),
          aiMockupPrompt: (p.aiMockupPrompt || "").trim(),
          bestTime: (p.bestTime || "19:30").trim(),
          hashtags: Array.isArray(p.hashtags) ? p.hashtags : ["#coldfax"],
          published: false,
        })
      );

      onAddPosts(mapped.filter((m) => m.phrase.length > 0), mode === "weekly");
      setTheme("");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Errore durante la generazione Autopilot."
      );
    } finally {
      setGenerating(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "giorno",
      "orario",
      "colore_maglia",
      "frase",
      "caption",
      "hashtags",
      "prompt_chatgpt",
      "pubblicato",
    ];
    const escape = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = posts.map((p) =>
      [
        escape(p.dayLabel),
        escape(p.bestTime),
        escape(p.teeColor === "black" ? "Nera" : "Bianca"),
        escape(p.phrase),
        escape(p.caption),
        escape(p.hashtags.join(" ")),
        escape(p.aiMockupPrompt),
        escape(p.published ? "si" : "no"),
      ].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "coldfax-autopilot-schedule.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onCopy("", "CSV esportato per Buffer / Later / Make.com");
  };

  const filteredCalendar =
    phaseFilter === "Tutti"
      ? CONTENT_PLAN_14_DAYS
      : CONTENT_PLAN_14_DAYS.filter((d) => d.phase === phaseFilter);

  return (
    <div className="space-y-14">
      {/* Autopilot Command Bar */}
      <section className="space-y-6 border-b border-[#E2E2DC] pb-10">
        <div className="max-w-2xl">
          <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl">
            Autopilot giornaliero · @cold.fax
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C5C57] sm:text-base">
            I primi 3 post sono già pronti qui sotto. Genera in un clic il{" "}
            <strong className="font-semibold text-[#111110]">
              contenuto del giorno
            </strong>{" "}
            o un intero{" "}
            <strong className="font-semibold text-[#111110]">
              piano settimanale (7 post)
            </strong>{" "}
            e poi esporta il CSV per Buffer, Later o Make.com.
          </p>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <input
            type="text"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="Spunto opzionale (es. lunedì, ex tossici, insonnia, venerdì sera)..."
            className="flex-1 rounded-md border border-[#E2E2DC] bg-white px-3.5 py-2.5 text-sm text-[#111110] placeholder:text-[#8A8A84] focus:border-[#111110] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={generating !== null}
              onClick={() => handleGenerate("daily")}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27] disabled:opacity-60"
            >
              {generating === "daily" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Contenuto del giorno
            </button>
            <button
              type="button"
              disabled={generating !== null}
              onClick={() => handleGenerate("weekly")}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#111110] bg-white px-4 py-2.5 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#EFEFEC] disabled:opacity-60"
            >
              {generating === "weekly" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Piano settimanale (7 post)
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-3.5 py-2.5 text-xs font-medium text-[#111110] transition-colors hover:border-[#111110]"
            >
              <Download className="h-3.5 w-3.5" />
              Esporta CSV
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-[#B91C1C]/30 bg-[#B91C1C]/5 px-3.5 py-2.5 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}
      </section>

      {/* Ready-to-Publish Post Queue */}
      <section className="space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-2xl font-semibold text-[#111110]">
            01. Coda post pronti ({posts.length})
          </h3>
          <span className="font-mono text-xs tabular-nums text-[#5C5C57]">
            Pubblicati: {posts.filter((p) => p.published).length} / {posts.length}
          </span>
        </div>

        <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
          {posts.map((post) => {
            const fullCaption = `${post.caption}\n\n${post.hashtags.join(" ")}`;
            return (
              <article
                key={post.id}
                className={`grid grid-cols-1 gap-6 py-8 transition-opacity lg:grid-cols-12 lg:gap-8 ${
                  post.published ? "opacity-60" : "opacity-100"
                }`}
              >
                {/* Preview */}
                <div className="space-y-2 lg:col-span-3">
                  {post.generatedImage ? (
                    <img
                      src={post.generatedImage}
                      alt={`Foto reale ${post.dayLabel}: ${post.phrase}`}
                      referrerPolicy="no-referrer"
                      className="aspect-[3/4] w-full rounded-sm border border-[#E2E2DC] object-cover object-center"
                    />
                  ) : (
                    <TeeMockup
                      shirtText={post.shirtText}
                      teeColor={post.teeColor}
                      fontId={post.fontId}
                      inkStyle="ink"
                      framing="candid_closeup"
                      scale={0.85}
                      aspectClass="aspect-[4/5]"
                      className="rounded-sm border border-[#E2E2DC]"
                      alt={`Anteprima ${post.dayLabel}: ${post.phrase}`}
                    />
                  )}
                  {post.generatedImage && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadVerifiedImage(
                            post.generatedImage!,
                            `coldfax-${post.id}`,
                            "jpeg"
                          )
                            .then(() => onCopy("", "Foto JPG verificata scaricata"))
                            .catch(() => onCopy("", "Errore download foto"))
                        }
                        className="flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#E2E2DC] bg-white px-2 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                      >
                        <Download className="h-3 w-3" />
                        JPG
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadVerifiedImage(
                            post.generatedImage!,
                            `coldfax-${post.id}`,
                            "png"
                          )
                            .then(() => onCopy("", "Foto PNG verificata scaricata"))
                            .catch(() => onCopy("", "Errore download foto"))
                        }
                        className="flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#E2E2DC] bg-white px-2 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                      >
                        <Download className="h-3 w-3" />
                        PNG
                      </button>
                    </div>
                  )}
                  {post.generatedImageNote && (
                    <p className="text-[11px] leading-snug text-[#B91C1C]">
                      {post.generatedImageNote}
                    </p>
                  )}
                </div>

                {/* Details */}
                <div className="flex flex-col justify-between gap-5 lg:col-span-9">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-[#5C5C57]">
                        <span className="font-mono font-semibold text-[#111110]">
                          {post.dayLabel}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums">
                          Ore {post.bestTime}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          Maglia {post.teeColor === "black" ? "Nera" : "Bianca"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onTogglePublished(post.id)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                            post.published
                              ? "border-[#111110] bg-[#111110] text-white"
                              : "border-[#E2E2DC] bg-white text-[#111110] hover:border-[#111110]"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {post.published ? "Pubblicato" : "Segna pubblicato"}
                        </button>
                        {posts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeletePost(post.id)}
                            aria-label="Rimuovi post"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] bg-white text-[#5C5C57] hover:border-[#B91C1C] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-[#5C5C57]">
                        Frase maglietta
                      </div>
                      <h4 className="font-display mt-1 text-xl font-semibold leading-snug text-[#111110]">
                        “{post.phrase}”
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <div className="text-xs font-semibold text-[#111110]">
                          Caption IG
                        </div>
                        <p className="mt-1 text-sm text-[#111110]">
                          {post.caption}
                        </p>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#111110]">
                          Hashtag
                        </div>
                        <p className="mt-1 font-mono text-xs leading-relaxed text-[#5C5C57]">
                          {post.hashtags.join(" ")}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-[#E2E2DC] pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#111110]">
                          Prompt mockup ChatGPT
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onCopy(
                              post.aiMockupPrompt,
                              `Prompt ${post.dayLabel} copiato`
                            )
                          }
                          className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-medium text-[#B91C1C] underline underline-offset-4 hover:opacity-75"
                        >
                          <Copy className="h-3 w-3" />
                          Copia prompt
                        </button>
                      </div>
                      <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-[#5C5C57]">
                        {post.aiMockupPrompt}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onCopy(fullCaption, `Caption + hashtag copiati`)
                      }
                      className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A27]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copia caption + hashtag
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onCopy(
                          `FRASE: ${post.phrase}\nCAPTION: ${post.caption}\nORARIO: ${post.bestTime}\nHASHTAG: ${post.hashtags.join(" ")}\n\nPROMPT CHATGPT:\n${post.aiMockupPrompt}`,
                          "Scheda post completa copiata"
                        )
                      }
                      className="cursor-pointer whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:border-[#111110]"
                    >
                      Copia scheda completa
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Growth Routine */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#111110]">
          02. Routine di crescita (quotidiana & settimanale)
        </h3>
        <div className="overflow-x-auto border-y border-[#E2E2DC]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E2DC] text-xs font-medium text-[#5C5C57]">
                <th className="py-3 pr-4">Frequenza</th>
                <th className="py-3 pr-4">Azione operativa</th>
                <th className="py-3 text-right">Impegno / KPI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2DC]">
              {GROWTH_ROUTINE.map((row) => (
                <tr key={row.id}>
                  <td className="py-3.5 pr-4 whitespace-nowrap text-xs font-semibold text-[#111110]">
                    {row.cadence}
                  </td>
                  <td className="py-3.5 pr-4 text-sm text-[#111110]">
                    {row.task}
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap font-mono text-xs text-[#5C5C57]">
                    {row.target}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Automation Overview */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#111110]">
          03. Stack collegamenti automatici
        </h3>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {AUTOMATION_GUIDES.map((guide) => (
            <div
              key={guide.id}
              className="flex flex-col border-t border-[#111110] pt-5"
            >
              <div className="text-xs text-[#5C5C57]">{guide.tools}</div>
              <h4 className="font-display mt-1 text-base font-semibold text-[#111110]">
                {guide.title}
              </h4>
              <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#5C5C57]">
                {guide.steps.map((s, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-mono shrink-0 text-[#111110]">
                      {idx + 1}.
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* 14-day Calendar */}
      <section className="space-y-6 border-t border-[#E2E2DC] pt-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#111110]">
              04. Piano 14 giorni di lancio
            </h3>
            <p className="mt-1 text-xs text-[#5C5C57]">
              Completati: {completedDays.length} / 14 giorni
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-md bg-[#EFEFEC] p-1">
            {(
              ["Tutti", "Warm-up", "Test Virali", "Conversione"] as PhaseFilter[]
            ).map((phase) => (
              <button
                key={phase}
                type="button"
                onClick={() => setPhaseFilter(phase)}
                className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  phaseFilter === phase
                    ? "bg-white text-[#111110] shadow-xs"
                    : "text-[#5C5C57] hover:text-[#111110]"
                }`}
              >
                {phase}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
          {filteredCalendar.map((item) => {
            const done = completedDays.includes(item.day);
            return (
              <article
                key={item.day}
                className={`grid grid-cols-1 gap-4 py-5 transition-opacity lg:grid-cols-12 lg:items-center lg:gap-6 ${
                  done ? "opacity-55" : "opacity-100"
                }`}
              >
                <div className="flex items-center gap-3 lg:col-span-3">
                  <button
                    type="button"
                    onClick={() => onToggleDay(item.day)}
                    aria-label={`Segna giorno ${item.day} completato`}
                    className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
                      done
                        ? "border-[#111110] bg-[#111110] text-white"
                        : "border-[#C9C9C1] bg-white text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <div>
                    <div className="font-mono text-xs font-semibold tabular-nums text-[#111110]">
                      Giorno {String(item.day).padStart(2, "0")} · {item.bestTime}
                    </div>
                    <div className="text-[11px] text-[#5C5C57]">
                      {item.phase} · {item.platform}
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div
                    className={`text-sm font-medium text-[#111110] ${
                      done ? "line-through" : ""
                    }`}
                  >
                    {item.subject}
                  </div>
                  <div className="text-xs text-[#5C5C57]">
                    {item.visualDirection}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 lg:col-span-4 lg:justify-end">
                  <span className="text-xs text-[#5C5C57]">
                    “{item.hookOnScreen}”
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onCopy(
                        `${item.hookOnScreen}\n${item.cta}`,
                        `Hook Giorno ${item.day} copiato`
                      )
                    }
                    className="shrink-0 cursor-pointer text-xs font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                  >
                    Copia
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
