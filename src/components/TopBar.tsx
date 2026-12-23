import React from "react";

export type StudioTab = "store" | "top8" | "archivio" | "piano" | "bio";

interface TopBarProps {
  activeTab: StudioTab;
  cartCount: number;
  onTabChange: (tab: StudioTab) => void;
  onOpenCart: () => void;
}

const NAV_ITEMS: { id: StudioTab; label: string }[] = [
  { id: "store", label: "Store" },
  { id: "top8", label: "Post Virali" },
  { id: "archivio", label: "Archivio" },
  { id: "piano", label: "Autopilot" },
  { id: "bio", label: "Bio & POD" },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  cartCount,
  onTabChange,
  onOpenCart,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E2DC] bg-[#F7F7F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => onTabChange("store")}
          className="font-display cursor-pointer whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-[#111110] transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110]"
        >
          cold.fax
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Navigazione principale"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative cursor-pointer whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] ${
                  isActive
                    ? "text-[#111110]"
                    : "text-[#5C5C57] hover:text-[#111110]"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#111110]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onOpenCart}
            className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-[#111110] px-4 py-2 text-xs font-semibold tabular-nums text-[#F7F7F5] transition-colors duration-150 hover:bg-[#2A2A27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F7F5]"
          >
            {cartCount > 0 ? `Carrello (${cartCount})` : "Carrello"}
          </button>
        </div>
      </div>

      {/* Mobile horizontal tab strip (only below md) */}
      <div className="flex items-center gap-5 overflow-x-auto border-t border-[#E2E2DC] px-4 py-2.5 md:hidden">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`cursor-pointer whitespace-nowrap shrink-0 text-xs font-medium transition-colors ${
                isActive
                  ? "text-[#111110] underline underline-offset-4"
                  : "text-[#5C5C57]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
