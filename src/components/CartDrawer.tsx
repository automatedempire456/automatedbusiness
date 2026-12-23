import React, { useMemo, useState } from "react";
import { Check, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import {
  BUNDLE_DISCOUNT_EUR,
  FREE_SHIPPING_THRESHOLD_EUR,
  STANDARD_SHIPPING_EUR,
  formatEur,
} from "../data/storeData";
import type { CartItem, DemoOrder, StoreProduct, StoreSize } from "../types";

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: StoreProduct[];
  lastOrder: DemoOrder | null;
  onClose: () => void;
  onUpdateQty: (productId: string, size: StoreSize, delta: number) => void;
  onRemoveItem: (productId: string, size: StoreSize) => void;
  onCompleteOrder: (order: DemoOrder) => void;
  onClearLastOrder: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  cart,
  products,
  lastOrder,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCompleteOrder,
  onClearLastOrder,
}) => {
  const [step, setStep] = useState<"cart" | "checkout" | "confirmed">("cart");
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "carta" | "apple_pay" | "contrassegno"
  >("carta");
  const [formError, setFormError] = useState<string | null>(null);

  const detailedItems = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        return { ...item, product };
      })
      .filter((x): x is CartItem & { product: StoreProduct } => x !== null);
  }, [cart, products]);

  const totalUnits = useMemo(
    () => detailedItems.reduce((sum, i) => sum + i.quantity, 0),
    [detailedItems]
  );

  const subtotalEur = useMemo(
    () =>
      detailedItems.reduce((sum, i) => sum + i.product.priceEur * i.quantity, 0),
    [detailedItems]
  );

  const bundlePairs = Math.floor(totalUnits / 2);
  const discountEur = bundlePairs * BUNDLE_DISCOUNT_EUR;
  const afterDiscountEur = Math.max(0, subtotalEur - discountEur);
  const freeShippingReached = afterDiscountEur >= FREE_SHIPPING_THRESHOLD_EUR;
  const shippingEur =
    totalUnits === 0 || freeShippingReached ? 0 : STANDARD_SHIPPING_EUR;
  const totalEur = afterDiscountEur + shippingEur;
  const remainingForFreeShip = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_EUR - afterDiscountEur
  );

  if (!open) return null;

  const handleClose = () => {
    if (step === "confirmed") {
      onClearLastOrder();
      setStep("cart");
    }
    setFormError(null);
    onClose();
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !email.trim() || !address.trim() || !city.trim()) {
      setFormError("Compila nome, email, indirizzo e città per confermare.");
      return;
    }
    setFormError(null);

    const orderNum = `DF-${Math.floor(1000 + Math.random() * 9000)}`;
    const order: DemoOrder = {
      orderNumber: orderNum,
      createdAt: new Date().toLocaleDateString("it-IT", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      customerName: customerName.trim(),
      email: email.trim(),
      address: address.trim(),
      city: city.trim(),
      postalCode: postalCode.trim() || "—",
      paymentMethod,
      items: detailedItems.map((item) => ({
        productId: item.productId,
        title: item.product.title,
        colorLabel: item.product.colorLabel,
        size: item.size,
        quantity: item.quantity,
        unitPriceEur: item.product.priceEur,
      })),
      subtotalEur,
      discountEur,
      shippingEur,
      totalEur,
    };

    onCompleteOrder(order);
    setStep("confirmed");
  };

  const effectiveView =
    step === "confirmed" && lastOrder
      ? "confirmed"
      : step === "checkout" && detailedItems.length > 0
      ? "checkout"
      : "cart";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111110]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Carrello cold.fax"
      onClick={handleClose}
    >
      <div
        className="flex h-full w-full max-w-[440px] flex-col border-l border-[#E2E2DC] bg-[#F7F7F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E2DC] px-6 py-4">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-[#111110]">
              {effectiveView === "confirmed"
                ? "Ordine confermato"
                : effectiveView === "checkout"
                ? "Checkout rapido"
                : `Carrello (${totalUnits})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Chiudi carrello"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] bg-white text-[#111110] hover:border-[#111110]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free shipping & bundle bar */}
        {effectiveView !== "confirmed" && detailedItems.length > 0 && (
          <div className="border-b border-[#E2E2DC] bg-white px-6 py-3 text-xs text-[#5C5C57]">
            <div className="flex items-center justify-between gap-2">
              <span>
                {freeShippingReached
                  ? "Spedizione gratuita sbloccata."
                  : `Mancano ${formatEur(remainingForFreeShip)} per la spedizione gratis.`}
              </span>
              {totalUnits % 2 === 1 && (
                <span className="font-semibold text-[#B91C1C]">
                  +1 tee = -€10
                </span>
              )}
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#E2E2DC]">
              <div
                className="h-full bg-[#111110] transition-transform duration-300"
                style={{
                  transformOrigin: "left",
                  transform: `scaleX(${Math.min(
                    1,
                    afterDiscountEur / FREE_SHIPPING_THRESHOLD_EUR
                  )})`,
                }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {effectiveView === "confirmed" && lastOrder ? (
            <div className="space-y-6">
              <div className="flex items-center gap-3 border-b border-[#E2E2DC] pb-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#111110] text-white">
                  <Check className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-sm font-semibold tabular-nums text-[#111110]">
                    Ordine #{lastOrder.orderNumber} confermato
                  </div>
                  <div className="text-xs text-[#5C5C57]">
                    {lastOrder.createdAt} · Preparazione stampa on-demand
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#5C5C57]">
                <div className="font-semibold text-[#111110]">
                  Spedizione a
                </div>
                <p>
                  {lastOrder.customerName}
                  <br />
                  {lastOrder.address}
                  <br />
                  {lastOrder.postalCode} {lastOrder.city}
                  <br />
                  {lastOrder.email}
                </p>
              </div>

              <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
                {lastOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#111110]">
                        {item.title}
                      </div>
                      <div className="text-[#5C5C57]">
                        {item.colorLabel} · Taglia {item.size} · ×{item.quantity}
                      </div>
                    </div>
                    <span className="font-mono font-medium tabular-nums text-[#111110]">
                      {formatEur(item.unitPriceEur * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[#5C5C57]">
                  <span>Subtotale</span>
                  <span className="font-mono tabular-nums">
                    {formatEur(lastOrder.subtotalEur)}
                  </span>
                </div>
                {lastOrder.discountEur > 0 && (
                  <div className="flex justify-between font-medium text-[#B91C1C]">
                    <span>Sconto bundle</span>
                    <span className="font-mono tabular-nums">
                      -{formatEur(lastOrder.discountEur)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#5C5C57]">
                  <span>Spedizione</span>
                  <span className="font-mono tabular-nums">
                    {lastOrder.shippingEur === 0
                      ? "Gratuita"
                      : formatEur(lastOrder.shippingEur)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E2E2DC] pt-2 text-sm font-semibold text-[#111110]">
                  <span>Totale</span>
                  <span className="font-mono tabular-nums">
                    {formatEur(lastOrder.totalEur)}
                  </span>
                </div>
              </div>

              <p className="rounded-md border border-[#E2E2DC] bg-white p-3 text-[11px] leading-relaxed text-[#5C5C57]">
                Ordine salvato in anteprima locale per testare il checkout. Per
                incassare pagamenti reali collega Shopify + Printify dalla
                sezione <strong className="text-[#111110]">Bio & POD</strong>.
              </p>

              <button
                type="button"
                onClick={handleClose}
                className="h-11 w-full cursor-pointer rounded-md bg-[#111110] text-xs font-semibold text-white hover:bg-[#2A2A27]"
              >
                Continua nello store
              </button>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <ShoppingBag
                className="h-10 w-10 text-[#9C9C95]"
                strokeWidth={1.25}
              />
              <div>
                <p className="text-sm font-semibold text-[#111110]">
                  Il carrello è vuoto
                </p>
                <p className="mt-1 text-xs text-[#5C5C57]">
                  Aggiungi 2 magliette per attivare subito lo sconto bundle di{" "}
                  {formatEur(BUNDLE_DISCOUNT_EUR)}.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="cursor-pointer rounded-md bg-[#111110] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2A2A27]"
              >
                Sfoglia il drop
              </button>
            </div>
          ) : effectiveView === "checkout" ? (
            <form id="coldfax-checkout" onSubmit={handleSubmitOrder} className="space-y-4">
              <button
                type="button"
                onClick={() => setStep("cart")}
                className="cursor-pointer text-xs font-medium text-[#5C5C57] underline underline-offset-4 hover:text-[#111110]"
              >
                Torna al carrello
              </button>

              <label className="block">
                <span className="text-xs font-semibold text-[#111110]">
                  Nome e cognome
                </span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Marco Rossi"
                  className="mt-1.5 w-full rounded-md border border-[#E2E2DC] bg-white px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#111110]">
                  Email per tracciamento
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@email.com"
                  className="mt-1.5 w-full rounded-md border border-[#E2E2DC] bg-white px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#111110]">
                  Indirizzo
                </span>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Via Roma 14"
                  className="mt-1.5 w-full rounded-md border border-[#E2E2DC] bg-white px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-[#111110]">
                    Città
                  </span>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Milano"
                    className="mt-1.5 w-full rounded-md border border-[#E2E2DC] bg-white px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#111110]">
                    CAP
                  </span>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="20121"
                    className="mt-1.5 w-full rounded-md border border-[#E2E2DC] bg-white px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
                  />
                </label>
              </div>

              <div>
                <span className="text-xs font-semibold text-[#111110]">
                  Metodo di pagamento
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "carta", label: "Carta" },
                      { id: "apple_pay", label: "Apple Pay" },
                      { id: "contrassegno", label: "Alla consegna" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`h-10 cursor-pointer rounded-md border px-2 text-xs font-medium transition-colors ${
                        paymentMethod === m.id
                          ? "border-[#111110] bg-[#111110] text-white"
                          : "border-[#E2E2DC] bg-white text-[#111110] hover:border-[#111110]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {formError && (
                <p className="text-xs font-medium text-[#B91C1C]">
                  {formError}
                </p>
              )}
            </form>
          ) : (
            <div className="divide-y divide-[#E2E2DC]">
              {detailedItems.map(({ product, size, quantity }) => (
                <div
                  key={`${product.id}-${size}`}
                  className="flex gap-4 py-4 first:pt-0"
                >
                  <img
                    src={product.image}
                    alt={product.title}
                    referrerPolicy="no-referrer"
                    className="h-24 w-[72px] shrink-0 rounded-sm border border-[#E2E2DC] object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-[#111110]">
                          “{product.title}”
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id, size)}
                          aria-label="Rimuovi articolo"
                          className="shrink-0 cursor-pointer text-[#5C5C57] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-1 text-[11px] text-[#5C5C57]">
                        {product.colorLabel} · Taglia {size}
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-md border border-[#E2E2DC] bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, size, -1)}
                          aria-label="Diminuisci quantità"
                          className="flex h-7 w-7 cursor-pointer items-center justify-center text-[#111110] hover:bg-[#F7F7F5]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, size, 1)}
                          aria-label="Aumenta quantità"
                          className="flex h-7 w-7 cursor-pointer items-center justify-center text-[#111110] hover:bg-[#F7F7F5]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#111110]">
                        {formatEur(product.priceEur * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Totals & Action */}
        {effectiveView !== "confirmed" && detailedItems.length > 0 && (
          <div className="space-y-4 border-t border-[#E2E2DC] bg-white px-6 py-5">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#5C5C57]">
                <span>Subtotale</span>
                <span className="font-mono tabular-nums">
                  {formatEur(subtotalEur)}
                </span>
              </div>
              {discountEur > 0 && (
                <div className="flex justify-between font-semibold text-[#B91C1C]">
                  <span>Bundle 2+ tee ({bundlePairs}×)</span>
                  <span className="font-mono tabular-nums">
                    -{formatEur(discountEur)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#5C5C57]">
                <span>Spedizione</span>
                <span className="font-mono tabular-nums">
                  {shippingEur === 0 ? "Gratuita" : formatEur(shippingEur)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E2E2DC] pt-2 text-sm font-semibold text-[#111110]">
                <span>Totale</span>
                <span className="font-mono tabular-nums">
                  {formatEur(totalEur)}
                </span>
              </div>
            </div>

            {effectiveView === "checkout" ? (
              <button
                type="submit"
                form="coldfax-checkout"
                className="h-12 w-full cursor-pointer rounded-md bg-[#111110] text-sm font-semibold text-white transition-colors hover:bg-[#2A2A27]"
              >
                Conferma ordine — {formatEur(totalEur)}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep("checkout")}
                className="h-12 w-full cursor-pointer rounded-md bg-[#111110] text-sm font-semibold text-white transition-colors hover:bg-[#2A2A27]"
              >
                Vai al checkout — {formatEur(totalEur)}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
