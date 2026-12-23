import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Shirt,
  Star,
  Trash2,
} from "lucide-react";
import { AutopilotView } from "./components/AutopilotView";
import { BioLinkView } from "./components/BioLinkView";
import { BrandKitView } from "./components/BrandKitView";
import { CartDrawer } from "./components/CartDrawer";
import { FourthwallUploadView } from "./components/FourthwallUploadView";
import { GeneratorModal } from "./components/GeneratorModal";
import { MockupDrawer } from "./components/MockupDrawer";
import { ProductModal } from "./components/ProductModal";
import { ReelsStudioView } from "./components/ReelsStudioView";
import { SetupPodView } from "./components/SetupPodView";
import { StoreView } from "./components/StoreView";
import { TeeMockup } from "./components/TeeMockup";
import { TopBar, type StudioTab } from "./components/TopBar";
import { INITIAL_READY_POSTS } from "./data/autopilotData";
import {
  CATEGORY_LABELS,
  FONT_STYLES,
  HERO_IMAGE,
  INITIAL_PHRASES,
  PRIMARY_BIO_LINES,
} from "./data/brandData";
import { STORE_PRODUCTS } from "./data/storeData";
import { downloadVerifiedImage } from "./utils/exportCanvas";
import type {
  AutopilotPost,
  CartItem,
  DemoOrder,
  PhraseCategory,
  PhraseItem,
  StoreProduct,
  StoreSize,
} from "./types";

const STORAGE_KEYS = {
  phrases: "coldfax_phrases_v5",
  days: "coldfax_completed_days_v1",
  steps: "coldfax_completed_steps_v1",
  autopilot: "coldfax_autopilot_posts_v5",
  cart: "coldfax_cart_v2",
  orders: "coldfax_orders_v1",
  fourthwallUploaded: "coldfax_fourthwall_uploaded_v2",
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>("store");
  const [bioSubTab, setBioSubTab] = useState<
    "kit" | "upload" | "bio" | "setup"
  >("kit");
  const [viralSubTab, setViralSubTab] = useState<"reels" | "static">("reels");

  const [phrases, setPhrases] = useState<PhraseItem[]>(() =>
    readStorage<PhraseItem[]>(STORAGE_KEYS.phrases, INITIAL_PHRASES)
  );
  const [completedDays, setCompletedDays] = useState<number[]>(() =>
    readStorage<number[]>(STORAGE_KEYS.days, [])
  );
  const [completedSteps, setCompletedSteps] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.steps, [])
  );
  const [autopilotPosts, setAutopilotPosts] = useState<AutopilotPost[]>(() =>
    readStorage<AutopilotPost[]>(STORAGE_KEYS.autopilot, INITIAL_READY_POSTS)
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, [])
  );
  const [orders, setOrders] = useState<DemoOrder[]>(() =>
    readStorage<DemoOrder[]>(STORAGE_KEYS.orders, [])
  );
  const [uploadedIds, setUploadedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.fourthwallUploaded, [])
  );

  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(
    null
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<DemoOrder | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<"tutte" | PhraseCategory>(
    "tutte"
  );
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [editingPhrase, setEditingPhrase] = useState<PhraseItem | null>(null);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.phrases, JSON.stringify(phrases));
    } catch {
      // Ignore storage quota errors
    }
  }, [phrases]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.days,
        JSON.stringify(completedDays)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [completedDays]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.steps,
        JSON.stringify(completedSteps)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [completedSteps]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.autopilot,
        JSON.stringify(autopilotPosts)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [autopilotPosts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.fourthwallUploaded,
        JSON.stringify(uploadedIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [uploadedIds]);

  const handleToggleFourthwallUploaded = (id: string) => {
    setUploadedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2400);
  };

  const handleCopy = (text: string, label: string) => {
    if (text) {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
    showToast(label);
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleAddToCart = (
    product: StoreProduct,
    size: StoreSize,
    quantity: number
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.size === size
      );
      if (idx >= 0) {
        return prev.map((i, k) =>
          k === idx ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { productId: product.id, size, quantity }];
    });
    setCartOpen(true);
    showToast(`Aggiunta al carrello: ${product.title} (${size})`);
  };

  const handleUpdateCartQty = (
    productId: string,
    size: StoreSize,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId && i.size === size
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, size: StoreSize) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.size === size))
    );
  };

  const handleCompleteOrder = (order: DemoOrder) => {
    setOrders((prev) => [order, ...prev]);
    setLastOrder(order);
    setCart([]);
    showToast(`Ordine #${order.orderNumber} confermato`);
  };

  const filteredPhrases = useMemo(() => {
    return phrases.filter((p) => {
      if (categoryFilter !== "tutte" && p.category !== categoryFilter) {
        return false;
      }
      if (onlyCustom && !p.isCustom) return false;
      return true;
    });
  }, [phrases, categoryFilter, onlyCustom]);

  const topPicks = useMemo(() => {
    return phrases
      .filter((p) => p.isTopPick)
      .sort((a, b) => {
        const ra = a.topRank ?? 999;
        const rb = b.topRank ?? 999;
        if (ra !== rb) return ra - rb;
        return a.indexNumber - b.indexNumber;
      });
  }, [phrases]);

  const customCount = useMemo(
    () => phrases.filter((p) => p.isCustom).length,
    [phrases]
  );

  const handleToggleTopPick = (id: string) => {
    setPhrases((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isTopPick: !item.isTopPick } : item
      )
    );
  };

  const handleDeleteCustom = (id: string) => {
    setPhrases((prev) => prev.filter((item) => item.id !== id));
    showToast("Frase rimossa");
  };

  const handleUpdatePhrase = (updated: PhraseItem) => {
    setPhrases((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setEditingPhrase(updated);
    showToast("Modifiche salvate");
  };

  const handleAddGenerated = (items: PhraseItem[]) => {
    setPhrases((prev) => [...items, ...prev]);
    setActiveTab("archivio");
    setCategoryFilter("tutte");
    setOnlyCustom(false);
    showToast(`${items.length} nuove frasi aggiunte a cold.fax`);
  };

  const handleToggleDay = (day: number) => {
    setCompletedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleToggleStep = (stepId: string) => {
    setCompletedSteps((prev) =>
      prev.includes(stepId)
        ? prev.filter((id) => id !== stepId)
        : [...prev, stepId]
    );
  };

  const handleAddAutopilotPosts = (
    newPosts: AutopilotPost[],
    replaceWeekly?: boolean
  ) => {
    if (replaceWeekly) {
      setAutopilotPosts(newPosts);
      showToast("Piano settimanale da 7 post pronto");
    } else {
      setAutopilotPosts((prev) => [...newPosts, ...prev]);
      showToast("Contenuto del giorno pronto");
    }
  };

  const handleTogglePostPublished = (id: string) => {
    setAutopilotPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, published: !p.published } : p))
    );
  };

  const handleDeleteAutopilotPost = (id: string) => {
    setAutopilotPosts((prev) => prev.filter((p) => p.id !== id));
    showToast("Post rimosso");
  };

  const handleCopyAllFiltered = () => {
    const joined = filteredPhrases
      .map((p, idx) => `${idx + 1}. ${p.text}`)
      .join("\n");
    handleCopy(joined, `${filteredPhrases.length} frasi copiate negli appunti`);
  };

  const nextIndexNumber = useMemo(() => {
    const max = phrases.reduce((acc, p) => Math.max(acc, p.indexNumber), 0);
    return max + 1;
  }, [phrases]);

  const primaryBioString = PRIMARY_BIO_LINES.join("\n");

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111110]">
      <TopBar
        activeTab={activeTab}
        cartCount={cartCount}
        onTabChange={setActiveTab}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        {activeTab === "store" && (
          <StoreView
            products={STORE_PRODUCTS}
            onSelectProduct={setSelectedProduct}
            onAddToCart={handleAddToCart}
            onNavigateToSetup={() => {
              setBioSubTab("upload");
              setActiveTab("bio");
            }}
            onNavigateToViral={() => setActiveTab("top8")}
          />
        )}

        {activeTab === "top8" && (
          <section className="space-y-8">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2DC] pb-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl">
                  {viralSubTab === "reels"
                    ? "Reels 9:16 pronti (6)"
                    : `Post Virali (${topPicks.length})`}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#5C5C57] sm:text-base">
                  {viralSubTab === "reels"
                    ? "Video verticali 1080×1920 pronti da scaricare per Instagram Reels e TikTok, già impostati con hook e caption in inglese per i 6 bestseller."
                    : "I primi 6 sono i bestseller verificati (NOFLTRS / Etsy / TikTok Shop) con foto candid, hook in inglese, orario, audio e CTA commento."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center gap-1 rounded-md bg-[#EFEFEC] p-1">
                  <button
                    type="button"
                    onClick={() => setViralSubTab("reels")}
                    className={`cursor-pointer whitespace-nowrap rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      viralSubTab === "reels"
                        ? "bg-white text-[#111110] shadow-xs"
                        : "text-[#5C5C57] hover:text-[#111110]"
                    }`}
                  >
                    Reels 9:16 (6)
                  </button>
                  <button
                    type="button"
                    onClick={() => setViralSubTab("static")}
                    className={`cursor-pointer whitespace-nowrap rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      viralSubTab === "static"
                        ? "bg-white text-[#111110] shadow-xs"
                        : "text-[#5C5C57] hover:text-[#111110]"
                    }`}
                  >
                    Post statici ({topPicks.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("store")}
                  className="cursor-pointer whitespace-nowrap text-xs font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
                >
                  Store
                </button>
              </div>
            </div>

            {viralSubTab === "reels" ? (
              <ReelsStudioView onCopy={handleCopy} />
            ) : topPicks.length === 0 ? (
              <div className="rounded-md border border-[#E2E2DC] bg-white p-12 text-center">
                <p className="text-sm text-[#5C5C57]">
                  Nessuna frase selezionata. Attiva la stella accanto alle frasi
                  nell'archivio per vederle qui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2">
                {topPicks.map((item, idx) => {
                  const fontInfo = FONT_STYLES[item.fontId];
                  const rankNum = item.topRank ?? idx + 1;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col border-b border-[#E2E2DC] pb-10"
                    >
                      {item.generatedImage ? (
                        <div className="overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#EAEAE5]">
                          <img
                            src={item.generatedImage}
                            alt={`Foto #${rankNum} cold.fax: ${item.text}`}
                            referrerPolicy="no-referrer"
                            className="aspect-[3/4] w-full object-cover object-center"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingPhrase(item)}
                          className="group block cursor-pointer overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#EAEAE5] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110]"
                        >
                          <TeeMockup
                            shirtText={item.shirtText}
                            teeColor={idx % 2 === 0 ? "black" : "white"}
                            fontId={item.fontId}
                            inkStyle={item.inkStyle}
                            framing="candid_closeup"
                            align="center"
                            aspectClass="aspect-[3/4]"
                            className="transition-transform duration-300 group-hover:scale-[1.015]"
                            alt={`Mockup #${rankNum} cold.fax: ${item.text}`}
                          />
                        </button>
                      )}

                      {item.generatedImageNote && (
                        <p className="mt-2 text-xs font-medium text-[#B91C1C]">
                          {item.generatedImageNote}
                        </p>
                      )}

                      <div className="mt-5 flex items-baseline justify-between gap-4">
                        <div className="text-xs text-[#5C5C57]">
                          <span className="font-mono font-semibold tabular-nums text-[#111110]">
                            Post #{String(rankNum).padStart(2, "0")}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{CATEGORY_LABELS[item.category]}</span>
                        </div>
                        <span className="text-xs text-[#5C5C57]">
                          {item.recommendedTee === "black" ? "Nera" : "Bianca"}{" "}
                          · {fontInfo.label}
                        </span>
                      </div>

                      <h3 className="font-display mt-2 text-lg font-semibold leading-snug text-[#111110]">
                        “{item.text}”
                      </h3>

                      <dl className="mt-4 space-y-3 text-sm">
                        {item.viralHook && (
                          <div className="border-t border-[#E2E2DC] pt-3">
                            <dt className="text-xs font-semibold text-[#111110]">
                              Hook 1° secondo · Orario {item.bestTime ?? "19:30"}
                            </dt>
                            <dd className="mt-0.5 text-xs leading-relaxed text-[#5C5C57]">
                              {item.viralHook}
                              {item.viralWhy ? ` — ${item.viralWhy}` : ""}
                            </dd>
                          </div>
                        )}

                        {item.ctaComment && (
                          <div>
                            <dt className="text-xs font-semibold text-[#111110]">
                              CTA commenti / Audio
                            </dt>
                            <dd className="mt-0.5 text-xs text-[#5C5C57]">
                              <span className="font-medium text-[#B91C1C]">
                                {item.ctaComment}
                              </span>
                              {item.audioVibe ? ` · ${item.audioVibe}` : ""}
                            </dd>
                          </div>
                        )}

                        <div>
                          <dt className="text-xs font-semibold text-[#111110]">
                            Caption corta
                          </dt>
                          <dd className="mt-0.5 text-sm text-[#111110]">
                            {item.caption}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-xs font-semibold text-[#111110]">
                            Hashtag set
                          </dt>
                          <dd className="mt-0.5 font-mono text-xs leading-relaxed text-[#5C5C57]">
                            {item.hashtags.join(" ")}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        {item.generatedImage && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                downloadVerifiedImage(
                                  item.generatedImage!,
                                  `coldfax-${String(rankNum).padStart(2, "0")}`,
                                  "png"
                                )
                                  .then(() =>
                                    showToast(
                                      `Foto #${rankNum} PNG verificata scaricata`
                                    )
                                  )
                                  .catch(() =>
                                    showToast(
                                      "Errore esportazione foto, riprova."
                                    )
                                  )
                              }
                              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Scarica foto (.png)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadVerifiedImage(
                                  item.generatedImage!,
                                  `coldfax-${String(rankNum).padStart(2, "0")}`,
                                  "jpeg"
                                )
                                  .then(() =>
                                    showToast(
                                      `Foto #${rankNum} JPG verificata scaricata`
                                    )
                                  )
                                  .catch(() =>
                                    showToast(
                                      "Errore esportazione foto, riprova."
                                    )
                                  )
                              }
                              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-3.5 py-2 text-xs font-medium text-[#111110] transition-colors hover:border-[#111110]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              .jpg
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              `${item.caption}\n\n${item.ctaComment ? item.ctaComment + "\n\n" : ""}${item.hashtags.join(" ")}`,
                              `Post #${rankNum} copiato`
                            )
                          }
                          className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#111110] bg-white px-4 py-2 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#F7F7F5]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copia caption + CTA
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPhrase(item)}
                          className="cursor-pointer whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-4 py-2 text-xs font-medium text-[#111110] transition-colors hover:border-[#111110]"
                        >
                          PNG Printify
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "archivio" && (
          <div className="space-y-10">
            <section className="grid grid-cols-1 items-stretch gap-8 border-b border-[#E2E2DC] pb-10 lg:grid-cols-12">
              <div className="flex flex-col justify-between gap-6 lg:col-span-7">
                <div>
                  <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl">
                    Archivio frasi ({phrases.length})
                  </h2>
                  <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-[#5C5C57] sm:text-base">
                    In testa trovi i 6 bestseller verificati con foto pronte,
                    seguiti dall’archivio completo. Apri qualsiasi riga per
                    modificare il mockup o esportare il PNG 3600×4800.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGeneratorOpen(true)}
                    className="cursor-pointer whitespace-nowrap rounded-md bg-[#111110] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2A2A27]"
                  >
                    Genera nuove frasi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(primaryBioString, "Bio @cold.fax copiata")
                    }
                    className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-4 py-2.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copia bio IG
                  </button>
                </div>
              </div>

              <div className="hidden overflow-hidden rounded-sm border border-[#E2E2DC] bg-[#1F2022] lg:col-span-5 lg:block">
                {!heroImgFailed ? (
                  <img
                    src={phrases[0]?.generatedImage || HERO_IMAGE}
                    alt="Esempio stampa cold.fax"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="aspect-[4/3] h-full max-h-[260px] w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[#232426]">
                    <Shirt className="h-10 w-10 text-neutral-500" />
                  </div>
                )}
              </div>
            </section>

            {/* Filter & Copy Controls */}
            <section className="space-y-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-[#EFEFEC] p-1">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("tutte")}
                    className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                      categoryFilter === "tutte"
                        ? "bg-white text-[#111110] shadow-xs"
                        : "text-[#5C5C57] hover:text-[#111110]"
                    }`}
                  >
                    Tutte
                  </button>
                  {(Object.keys(CATEGORY_LABELS) as PhraseCategory[]).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                          categoryFilter === cat
                            ? "bg-white text-[#111110] shadow-xs"
                            : "text-[#5C5C57] hover:text-[#111110]"
                        }`}
                      >
                        {CATEGORY_LABELS[cat]}
                      </button>
                    )
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {customCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setOnlyCustom((v) => !v)}
                      className={`cursor-pointer whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        onlyCustom
                          ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                          : "border-[#E2E2DC] bg-white text-[#111110] hover:border-[#111110]"
                      }`}
                    >
                      Solo generate ({customCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyAllFiltered}
                    className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] transition-colors hover:border-[#111110]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copia lista ({filteredPhrases.length})
                  </button>
                </div>
              </div>

              {filteredPhrases.length === 0 ? (
                <div className="rounded-md border border-[#E2E2DC] bg-white p-10 text-center">
                  <p className="text-sm text-[#5C5C57]">
                    Nessuna frase trovata con questi filtri.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter("tutte");
                      setOnlyCustom(false);
                    }}
                    className="mt-4 cursor-pointer rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Mostra tutto
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
                  {filteredPhrases.map((item) => (
                    <div
                      key={item.id}
                      className="group flex flex-col justify-between gap-4 py-4 transition-colors hover:bg-white/70 sm:flex-row sm:items-center sm:px-3"
                    >
                      <button
                        type="button"
                        onClick={() => setEditingPhrase(item)}
                        className="flex min-w-0 flex-1 cursor-pointer items-baseline gap-4 text-left"
                      >
                        <span className="font-mono w-7 shrink-0 text-xs tabular-nums text-[#5C5C57]">
                          {String(item.indexNumber).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium leading-snug text-[#111110] group-hover:underline group-hover:underline-offset-4">
                            “{item.text}”
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5C5C57]">
                            <span>{CATEGORY_LABELS[item.category]}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {item.recommendedTee === "black"
                                ? "Nera"
                                : item.recommendedTee === "white"
                                ? "Bianca"
                                : item.recommendedTee === "cream"
                                ? "Panna"
                                : "Grigia"}
                            </span>
                            {item.generatedImage && !item.generatedImageNote && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-[#111110]">
                                  Foto pronta
                                </span>
                              </>
                            )}
                            {item.isTopPick && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-[#B91C1C]">
                                  {item.topRank
                                    ? `Post #${item.topRank}`
                                    : "Virale"}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-2 pl-11 sm:pl-0">
                        <button
                          type="button"
                          onClick={() => handleToggleTopPick(item.id)}
                          aria-label={
                            item.isTopPick
                              ? "Rimuovi dai Post Virali"
                              : "Aggiungi ai Post Virali"
                          }
                          className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                            item.isTopPick
                              ? "border-[#111110] bg-[#111110] text-white"
                              : "border-[#E2E2DC] bg-white text-[#5C5C57] hover:border-[#111110] hover:text-[#111110]"
                          }`}
                        >
                          <Star
                            className="h-3.5 w-3.5"
                            fill={item.isTopPick ? "currentColor" : "none"}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.text, "Frase copiata")}
                          aria-label="Copia frase"
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] bg-white text-[#5C5C57] transition-colors hover:border-[#111110] hover:text-[#111110]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustom(item.id)}
                            aria-label="Elimina frase"
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] bg-white text-[#5C5C57] transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingPhrase(item)}
                          className="cursor-pointer whitespace-nowrap rounded-md border border-[#111110] bg-white px-3 py-2 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#111110] hover:text-white"
                        >
                          Mockup
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === "piano" && (
          <AutopilotView
            posts={autopilotPosts}
            completedDays={completedDays}
            onAddPosts={handleAddAutopilotPosts}
            onTogglePublished={handleTogglePostPublished}
            onDeletePost={handleDeleteAutopilotPost}
            onToggleDay={handleToggleDay}
            onCopy={handleCopy}
          />
        )}

        {activeTab === "bio" && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E2DC] pb-4">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-md bg-[#EFEFEC] p-1">
                <button
                  type="button"
                  onClick={() => setBioSubTab("kit")}
                  className={`cursor-pointer whitespace-nowrap rounded px-4 py-1.5 text-xs font-medium transition-colors ${
                    bioSubTab === "kit"
                      ? "bg-white text-[#111110] shadow-xs"
                      : "text-[#5C5C57] hover:text-[#111110]"
                  }`}
                >
                  Foto, Banner & Testi
                </button>
                <button
                  type="button"
                  onClick={() => setBioSubTab("upload")}
                  className={`cursor-pointer whitespace-nowrap rounded px-4 py-1.5 text-xs font-medium transition-colors ${
                    bioSubTab === "upload"
                      ? "bg-white text-[#111110] shadow-xs"
                      : "text-[#5C5C57] hover:text-[#111110]"
                  }`}
                >
                  Upload Fourthwall ({uploadedIds.length}/{STORE_PRODUCTS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBioSubTab("bio")}
                  className={`cursor-pointer whitespace-nowrap rounded px-4 py-1.5 text-xs font-medium transition-colors ${
                    bioSubTab === "bio"
                      ? "bg-white text-[#111110] shadow-xs"
                      : "text-[#5C5C57] hover:text-[#111110]"
                  }`}
                >
                  Bio & Griglia IG 3×3
                </button>
                <button
                  type="button"
                  onClick={() => setBioSubTab("setup")}
                  className={`cursor-pointer whitespace-nowrap rounded px-4 py-1.5 text-xs font-medium transition-colors ${
                    bioSubTab === "setup"
                      ? "bg-white text-[#111110] shadow-xs"
                      : "text-[#5C5C57] hover:text-[#111110]"
                  }`}
                >
                  Setup Printify & Margini
                </button>
              </div>

              {orders.length > 0 && (
                <span className="font-mono text-xs tabular-nums text-[#5C5C57]">
                  Ordini test salvati: {orders.length}
                </span>
              )}
            </div>

            {bioSubTab === "kit" ? (
              <BrandKitView onCopy={handleCopy} />
            ) : bioSubTab === "upload" ? (
              <FourthwallUploadView
                products={STORE_PRODUCTS}
                uploadedIds={uploadedIds}
                onToggleUploaded={handleToggleFourthwallUploaded}
                onCopy={handleCopy}
              />
            ) : bioSubTab === "bio" ? (
              <BioLinkView onCopy={handleCopy} />
            ) : (
              <SetupPodView
                completedSteps={completedSteps}
                onToggleStep={handleToggleStep}
              />
            )}
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-[#E2E2DC]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#5C5C57] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span>@cold.fax — Store & Launch Studio</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setGeneratorOpen(true)}
              className="cursor-pointer whitespace-nowrap font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
            >
              Genera nuove frasi
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="cursor-pointer whitespace-nowrap font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
            >
              Apri carrello ({cartCount})
            </button>
          </div>
        </div>
      </footer>

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onCopy={handleCopy}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={STORE_PRODUCTS}
        lastOrder={lastOrder}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCompleteOrder={handleCompleteOrder}
        onClearLastOrder={() => setLastOrder(null)}
      />

      <MockupDrawer
        phrase={editingPhrase}
        onClose={() => setEditingPhrase(null)}
        onSaveUpdate={handleUpdatePhrase}
        onCopy={handleCopy}
      />

      <GeneratorModal
        open={generatorOpen}
        nextIndexNumber={nextIndexNumber}
        onClose={() => setGeneratorOpen(false)}
        onAddPhrases={handleAddGenerated}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-md bg-[#111110] px-4 py-2.5 text-xs font-medium text-[#F7F7F5] shadow-lg"
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
