import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { CONTENT_PLAN_14_DAYS } from "../data/brandData";
import type { ContentDay } from "../types";

interface ContentPlanViewProps {
  completedDays: number[];
  onToggleDay: (day: number) => void;
  onCopy: (text: string, label: string) => void;
}

type PhaseFilter = "Tutti" | ContentDay["phase"];

export const ContentPlanView: React.FC<ContentPlanViewProps> = ({
  completedDays,
  onToggleDay,
  onCopy,
}) => {
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>("Tutti");

  const filtered =
    phaseFilter === "Tutti"
      ? CONTENT_PLAN_14_DAYS
      : CONTENT_PLAN_14_DAYS.filter((d) => d.phase === phaseFilter);

  const progressCount = completedDays.length;

  return (
    <section className="space-y-8">
      <div className="flex flex-col justify-between gap-6 border-b border-[#E2E2DC] pb-8 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl">
            Piano contenuti dei primi 14 giorni
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C5C57] sm:text-base">
            Una pubblicazione al giorno alternando Warm-up, Test virali e
            Conversione. Spunta i giorni completati man mano che pubblichi: lo
            stato resta salvato in locale.
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          <span className="font-mono text-xs tabular-nums text-[#5C5C57]">
            Completati: {progressCount} / 14 giorni
          </span>
          <div className="flex items-center gap-1 rounded-md bg-[#EFEFEC] p-1">
            {(["Tutti", "Warm-up", "Test Virali", "Conversione"] as PhaseFilter[]).map(
              (phase) => (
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
              )
            )}
          </div>
        </div>
      </div>

      {/* Editorial timeline rows */}
      <div className="divide-y divide-[#E2E2DC] border-b border-[#E2E2DC]">
        {filtered.map((item) => {
          const done = completedDays.includes(item.day);
          return (
            <article
              key={item.day}
              className={`grid grid-cols-1 gap-4 py-6 transition-opacity lg:grid-cols-12 lg:items-start lg:gap-8 ${
                done ? "opacity-60" : "opacity-100"
              }`}
            >
              {/* Day & Checkbox */}
              <div className="flex items-center gap-4 lg:col-span-2">
                <button
                  type="button"
                  onClick={() => onToggleDay(item.day)}
                  aria-label={`Segna giorno ${item.day} come ${done ? "non completato" : "completato"}`}
                  className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                    done
                      ? "border-[#111110] bg-[#111110] text-white"
                      : "border-[#C9C9C1] bg-white text-transparent hover:border-[#111110]"
                  }`}
                >
                  <Check className="h-4 w-4" />
                </button>
                <div>
                  <div className="font-mono text-sm font-semibold tabular-nums text-[#111110]">
                    Giorno {String(item.day).padStart(2, "0")}
                  </div>
                  <div className="text-xs text-[#5C5C57]">
                    {item.phase} · {item.bestTime}
                  </div>
                </div>
              </div>

              {/* Format & Subject */}
              <div className="space-y-1.5 lg:col-span-4">
                <div className="text-xs text-[#5C5C57]">
                  {item.platform} · {item.format}
                </div>
                <h3
                  className={`font-display text-base font-semibold text-[#111110] ${
                    done ? "line-through" : ""
                  }`}
                >
                  {item.subject}
                </h3>
                <p className="text-sm leading-relaxed text-[#5C5C57]">
                  {item.visualDirection}
                </p>
              </div>

              {/* Hook & Audio */}
              <div className="space-y-2 lg:col-span-4">
                <div>
                  <span className="text-xs font-semibold text-[#111110]">
                    Hook a schermo
                  </span>
                  <p className="mt-0.5 text-sm text-[#111110]">
                    “{item.hookOnScreen}”
                  </p>
                </div>
                <p className="text-xs text-[#5C5C57]">
                  <span className="font-medium text-[#111110]">Audio: </span>
                  {item.audioVibe}
                </p>
              </div>

              {/* CTA & Copy */}
              <div className="flex flex-col justify-between gap-3 lg:col-span-2 lg:items-end lg:text-right">
                <p className="text-xs leading-relaxed text-[#5C5C57]">
                  {item.cta}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onCopy(
                      `${item.hookOnScreen}\n\n${item.cta}`,
                      `Hook Giorno ${item.day} copiato`
                    )
                  }
                  className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copia hook
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
