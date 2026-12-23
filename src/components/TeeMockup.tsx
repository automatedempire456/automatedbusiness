import React, { useState } from "react";
import { Shirt } from "lucide-react";
import { FONT_STYLES, TEE_TEMPLATES } from "../data/brandData";
import type { FontStyleId, InkStyle, TeeColorId } from "../types";

interface TeeMockupProps {
  shirtText: string;
  teeColor: TeeColorId;
  fontId: FontStyleId;
  inkStyle: InkStyle;
  scale?: number;
  offsetY?: number;
  align?: "left" | "center";
  framing?: "candid_closeup" | "editorial";
  aspectClass?: string;
  className?: string;
  alt?: string;
}

/**
 * Calibration for tight candid smartphone crop (neck to mid-back filling ~85% of frame),
 * replicating the exact high-converting @dumbbfax Instagram grid composition.
 */
const CANDID_CROPS: Record<
  TeeColorId,
  {
    imgTransform: string;
    imgOrigin: string;
    printTopPercent: number;
    printLeftPercent: number;
    printWidthPercent: number;
    fontSizeVw: number;
    maxFontPx: number;
  }
> = {
  white: {
    imgTransform: "scale(2.15) translate(1%, -4%)",
    imgOrigin: "50% 44%",
    printTopPercent: 34,
    printLeftPercent: 49,
    printWidthPercent: 74,
    fontSizeVw: 2.35,
    maxFontPx: 27,
  },
  black: {
    imgTransform: "scale(2.05) translate(0%, -3%)",
    imgOrigin: "50% 43%",
    printTopPercent: 34,
    printLeftPercent: 50,
    printWidthPercent: 76,
    fontSizeVw: 2.35,
    maxFontPx: 27,
  },
  cream: {
    imgTransform: "scale(3.1) translate(1%, -7%)",
    imgOrigin: "50% 51%",
    printTopPercent: 36,
    printLeftPercent: 49,
    printWidthPercent: 72,
    fontSizeVw: 2.2,
    maxFontPx: 25,
  },
  heather: {
    imgTransform: "scale(2.45) translate(0%, -3%)",
    imgOrigin: "50% 38%",
    printTopPercent: 34,
    printLeftPercent: 49,
    printWidthPercent: 74,
    fontSizeVw: 2.25,
    maxFontPx: 26,
  },
};

export const TeeMockup: React.FC<TeeMockupProps> = ({
  shirtText,
  teeColor,
  fontId,
  inkStyle,
  scale = 1,
  offsetY = 0,
  align = "center",
  framing = "candid_closeup",
  aspectClass = "aspect-[4/5]",
  className = "",
  alt = "Mockup maglietta di spalle",
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const tee = TEE_TEMPLATES[teeColor];
  const font = FONT_STYLES[fontId];

  const isCandid = framing === "candid_closeup";
  const crop = CANDID_CROPS[teeColor];

  const inkClass =
    inkStyle === "crimson"
      ? tee.isDark
        ? "print-ink-crimson-light"
        : "print-ink-crimson"
      : tee.isDark
      ? "print-ink-light"
      : "print-ink-dark";

  const lines = shirtText.split("\n");

  const topPct = isCandid
    ? crop.printTopPercent + offsetY
    : tee.printBox.topPercent + offsetY;
  const leftPct = isCandid ? crop.printLeftPercent : tee.printBox.leftPercent;
  const widthPct = isCandid ? crop.printWidthPercent : tee.printBox.widthPercent;

  return (
    <div
      className={`relative overflow-hidden select-none bg-[#232322] ${aspectClass} ${className}`}
    >
      {!imgFailed ? (
        <img
          src={tee.image}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-300 ease-out"
          style={
            isCandid
              ? {
                  transform: crop.imgTransform,
                  transformOrigin: crop.imgOrigin,
                  filter: "contrast(1.03) saturate(0.96)",
                }
              : undefined
          }
          draggable={false}
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
          style={{
            background: tee.isDark
              ? "linear-gradient(160deg, #1E1F22 0%, #2F3136 100%)"
              : "linear-gradient(160deg, #F0EFEA 0%, #DCDBD3 100%)",
          }}
        >
          <Shirt
            className={`mb-3 h-10 w-10 ${tee.isDark ? "text-neutral-400" : "text-neutral-500"}`}
            strokeWidth={1.25}
          />
          <span
            className={`text-xs ${tee.isDark ? "text-neutral-300" : "text-neutral-600"}`}
          >
            {tee.label}
          </span>
        </div>
      )}

      {/* Typography print overlay filling back width cleanly in bold serif */}
      <div
        className="pointer-events-none absolute -translate-x-1/2"
        style={{
          top: `${topPct}%`,
          left: `${leftPct}%`,
          width: `${widthPct}%`,
        }}
      >
        <div
          className={`${inkClass} ${align === "center" ? "text-center" : "text-left"}`}
          style={{
            fontFamily: font.cssFamily,
            fontStyle: font.fontStyle,
            fontWeight: isCandid ? Math.max(font.fontWeight, 700) : font.fontWeight,
            letterSpacing: isCandid ? "-0.02em" : font.letterSpacing,
            lineHeight: isCandid ? 1.05 : font.lineHeight,
            textTransform: font.textTransform,
            fontSize: isCandid
              ? `clamp(9px, ${crop.fontSizeVw * scale}vw, ${Math.round(
                  crop.maxFontPx * scale
                )}px)`
              : `clamp(7px, ${Math.max(0.55, (tee.baseFontSizePx / 16) * scale * 0.72)}vw, ${Math.round(
                  tee.baseFontSizePx * scale * 1.15
                )}px)`,
          }}
        >
          {lines.map((line, i) => (
            <div key={i} className="whitespace-pre-wrap break-words">
              {line || "\u00A0"}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
