import React, { useState } from "react";
import { Check } from "lucide-react";
import { GARMENT_SPECS, SETUP_STEPS } from "../data/brandData";

interface SetupPodViewProps {
  completedSteps: string[];
  onToggleStep: (stepId: string) => void;
}

export const SetupPodView: React.FC<SetupPodViewProps> = ({
  completedSteps,
  onToggleStep,
}) => {
  const [selectedGarmentId, setSelectedGarmentId] = useState(GARMENT_SPECS[0].id);
  const [sellingPrice, setSellingPrice] = useState(36);
  const [chargeShipping, setChargeShipping] = useState(0);
  const [monthlyOrders, setMonthlyOrders] = useState(30);

  const garment =
    GARMENT_SPECS.find((g) => g.id === selectedGarmentId) ?? GARMENT_SPECS[0];

  const paymentFee = (sellingPrice + chargeShipping) * 0.029 + 0.25;
  const totalRevenuePerUnit = sellingPrice + chargeShipping;
  const totalCostPerUnit = garment.baseCostEur + garment.shippingItEur + paymentFee;
  const netMarginPerUnit = totalRevenuePerUnit - totalCostPerUnit;
  const marginPct =
    totalRevenuePerUnit > 0
      ? Math.round((netMarginPerUnit / totalRevenuePerUnit) * 100)
      : 0;
  const monthlyProfit = netMarginPerUnit * monthlyOrders;

  return (
    <section className="space-y-12">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2DC] pb-8 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl">
            Setup Printify / Gelato per partire oggi
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C5C57] sm:text-base">
            Sequenza minima operativa: zero magazzino, niente investimenti
            iniziali e margini chiari prima ancora di pubblicare il primo video.
          </p>
        </div>
        <div className="font-mono text-xs tabular-nums text-[#5C5C57]">
          Checklist: {completedSteps.length} / {SETUP_STEPS.length} completati
        </div>
      </div>

      {/* Step-by-step checklist */}
      <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
        {SETUP_STEPS.map((step, idx) => {
          const done = completedSteps.includes(step.id);
          return (
            <div
              key={step.id}
              className={`grid grid-cols-1 gap-5 py-6 transition-opacity lg:grid-cols-12 lg:gap-8 ${
                done ? "opacity-60" : "opacity-100"
              }`}
            >
              <div className="flex items-start gap-4 lg:col-span-4">
                <button
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  aria-label={`Segna step ${idx + 1} come ${done ? "da fare" : "completato"}`}
                  className={`mt-0.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                    done
                      ? "border-[#111110] bg-[#111110] text-white"
                      : "border-[#C9C9C1] bg-white text-transparent hover:border-[#111110]"
                  }`}
                >
                  <Check className="h-4 w-4" />
                </button>
                <div>
                  <div className="font-mono text-xs tabular-nums text-[#5C5C57]">
                    0{idx + 1} · {step.platform} · {step.duration}
                  </div>
                  <h3
                    className={`font-display mt-1 text-base font-semibold text-[#111110] ${
                      done ? "line-through" : ""
                    }`}
                  >
                    {step.title}
                  </h3>
                </div>
              </div>

              <div className="space-y-3 lg:col-span-8">
                <p className="text-sm leading-relaxed text-[#111110]">
                  {step.summary}
                </p>
                <ul className="space-y-1.5 text-sm text-[#5C5C57]">
                  {step.details.map((detail, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#111110]"
                      />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* Garment Comparison & Margin Calculator */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h3 className="font-display text-xl font-semibold text-[#111110]">
            Le 3 magliette base che funzionano davvero
          </h3>
          <div className="overflow-x-auto border-y border-[#E2E2DC]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E2DC] text-xs font-medium text-[#5C5C57]">
                  <th className="py-3 pr-4">Modello</th>
                  <th className="py-3 pr-4">Peso</th>
                  <th className="py-3 pr-4 text-right">Stampa</th>
                  <th className="py-3 text-right">Sped. IT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E2DC]">
                {GARMENT_SPECS.map((g) => {
                  const active = g.id === selectedGarmentId;
                  return (
                    <tr
                      key={g.id}
                      onClick={() => {
                        setSelectedGarmentId(g.id);
                        setSellingPrice(g.suggestedPriceEur);
                      }}
                      className={`cursor-pointer transition-colors ${
                        active ? "bg-white" : "hover:bg-white/60"
                      }`}
                    >
                      <td className="py-4 pr-4">
                        <div className="font-semibold text-[#111110]">
                          {g.name}
                          {active && (
                            <span className="ml-2 text-xs font-normal text-[#B91C1C]">
                              Selezionata
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-[#5C5C57]">
                          {g.provider}
                        </div>
                      </td>
                      <td className="py-4 pr-4 font-mono text-xs tabular-nums text-[#5C5C57]">
                        {g.weight}
                      </td>
                      <td className="py-4 pr-4 text-right font-mono text-xs tabular-nums text-[#111110]">
                        €{g.baseCostEur.toFixed(2)}
                      </td>
                      <td className="py-4 text-right font-mono text-xs tabular-nums text-[#111110]">
                        €{g.shippingItEur.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-[#5C5C57]">
            <span className="font-semibold text-[#111110]">
              {garment.name}:{" "}
            </span>
            {garment.why}
          </p>
        </div>

        {/* Live Margin Calculator */}
        <div className="rounded-md border border-[#E2E2DC] bg-white p-6 lg:col-span-5">
          <h3 className="font-display text-lg font-semibold text-[#111110]">
            Calcolatore margine reale
          </h3>
          <p className="mt-1 text-xs text-[#5C5C57]">
            Basato su {garment.name} (costo €{garment.baseCostEur.toFixed(2)} +
            spedizione €{garment.shippingItEur.toFixed(2)} + fee Stripe ~2.9%).
          </p>

          <div className="mt-6 space-y-5">
            <label className="block">
              <div className="flex justify-between text-xs text-[#5C5C57]">
                <span>Prezzo di vendita</span>
                <span className="font-mono font-semibold tabular-nums text-[#111110]">
                  €{sellingPrice}
                </span>
              </div>
              <input
                type="range"
                min={22}
                max={55}
                step={1}
                value={sellingPrice}
                onChange={(e) => setSellingPrice(Number(e.target.value))}
                className="mt-2 w-full accent-[#111110]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[#5C5C57]">
                <span>Spedizione addebitata al cliente</span>
                <span className="font-mono font-semibold tabular-nums text-[#111110]">
                  {chargeShipping === 0 ? "Gratuita (€0)" : `€${chargeShipping}`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={7}
                step={1}
                value={chargeShipping}
                onChange={(e) => setChargeShipping(Number(e.target.value))}
                className="mt-2 w-full accent-[#111110]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[#5C5C57]">
                <span>Ordini stimati al mese</span>
                <span className="font-mono font-semibold tabular-nums text-[#111110]">
                  {monthlyOrders} maglie
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={200}
                step={5}
                value={monthlyOrders}
                onChange={(e) => setMonthlyOrders(Number(e.target.value))}
                className="mt-2 w-full accent-[#111110]"
              />
            </label>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E2E2DC] pt-5">
            <div>
              <div className="text-xs text-[#5C5C57]">Utile netto / maglia</div>
              <div
                className={`font-mono mt-1 text-2xl font-semibold tabular-nums ${
                  netMarginPerUnit >= 10
                    ? "text-[#111110]"
                    : "text-[#B91C1C]"
                }`}
              >
                €{netMarginPerUnit.toFixed(2)}
              </div>
              <div className="font-mono text-xs tabular-nums text-[#5C5C57]">
                {marginPct}% margine
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5C5C57]">Stima mensile netta</div>
              <div className="font-mono mt-1 text-2xl font-semibold tabular-nums text-[#111110]">
                €{Math.round(monthlyProfit).toLocaleString("it-IT")}
              </div>
              <div className="font-mono text-xs tabular-nums text-[#5C5C57]">
                su {monthlyOrders} ordini
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
