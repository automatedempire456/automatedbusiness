import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  ImageDown,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import {
  REEL_PRESETS,
  type ReelPreset,
  type ReelTemplate,
  type ReelTextStyle,
} from "../data/reelPresets";
import {
  exportReelCoverJpg,
  exportReelVideo,
  getBestReelExportFormat,
  loadImageElement,
  renderReelFrame,
} from "../utils/reelExporter";

interface ReelsStudioViewProps {
  onCopy: (text: string, label: string) => void;
}

const POSTED_STORAGE_KEY = "coldfax_reels_posted_v2";

const TEMPLATE_LABELS: { id: ReelTemplate; label: string }[] = [
  { id: "pure_static", label: "Pure static" },
  { id: "slow_zoom", label: "Slow zoom" },
  { id: "split_hook", label: "Hook + cut" },
  { id: "pan_reveal", label: "Pan reveal" },
];

const TEXT_STYLE_LABELS: { id: ReelTextStyle; label: string }[] = [
  { id: "tiktok_clean", label: "Sans" },
  { id: "editorial_serif", label: "Serif" },
];

const DURATION_OPTIONS = [5, 6, 8];

function readPostedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(POSTED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function escapeCsvCell(val: string): string {
  const clean = val.replace(/\r?\n/g, " ");
  if (clean.includes(",") || clean.includes('"')) {
    return `"${clean.replace(/"/g, '""')}"`;
  }
  return clean;
}

export const ReelsStudioView: React.FC<ReelsStudioViewProps> = ({ onCopy }) => {
  const [selectedId, setSelectedId] = useState<string>(REEL_PRESETS[0].id);
  const selectedPreset = useMemo<ReelPreset>(
    () => REEL_PRESETS.find((p) => p.id === selectedId) ?? REEL_PRESETS[0],
    [selectedId]
  );

  // Default to pure static unaltered 9:16 photo with zero overlays
  const [hookText, setHookText] = useState<string>(selectedPreset.hookText);
  const [template, setTemplate] = useState<ReelTemplate>(selectedPreset.template);
  const [textStyle, setTextStyle] = useState<ReelTextStyle>(
    selectedPreset.textStyle
  );
  const [durationSec, setDurationSec] = useState<number>(
    selectedPreset.durationSec
  );
  const [showWatermark, setShowWatermark] = useState(false);
  const [showFilmGrain, setShowFilmGrain] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(false);

  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [loadedImages, setLoadedImages] = useState<HTMLImageElement[]>([]);
  const [loadingImgs, setLoadingImgs] = useState(true);
  const [imgError, setImgError] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [batchStatus, setBatchStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExportingCover, setIsExportingCover] = useState(false);
  const [postedIds, setPostedIds] = useState<string[]>(readPostedIds);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const lastFrameTimeRef = useRef<number | null>(null);

  const exportExt = useMemo(() => getBestReelExportFormat(), []);

  useEffect(() => {
    try {
      window.localStorage.setItem(POSTED_STORAGE_KEY, JSON.stringify(postedIds));
    } catch {
      // ignore storage errors
    }
  }, [postedIds]);

  const handleSelectPreset = (preset: ReelPreset) => {
    setSelectedId(preset.id);
    setHookText(preset.hookText);
    setTemplate(preset.template);
    setTextStyle(preset.textStyle);
    setDurationSec(preset.durationSec);
    setProgress(0);
    progressRef.current = 0;
    lastFrameTimeRef.current = null;
    setIsPlaying(true);
    setExportError(null);
  };

  useEffect(() => {
    let cancelled = false;
    setLoadingImgs(true);
    setImgError(null);

    Promise.all(selectedPreset.images.map((url) => loadImageElement(url)))
      .then((imgs) => {
        if (cancelled) return;
        setLoadedImages(imgs);
        setLoadingImgs(false);
      })
      .catch(() => {
        if (cancelled) return;
        setImgError("Failed to load tee image.");
        setLoadingImgs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedPreset.images]);

  // Real-time canvas preview loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || loadedImages.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = (p: number) => {
      renderReelFrame(ctx, p, {
        images: loadedImages,
        template,
        durationSec,
        hookText,
        subHookText: selectedPreset.subHookText,
        textStyle,
        showWatermark,
        showFilmGrain,
        showSafeZones,
        width: canvas.width,
        height: canvas.height,
      });
    };

    if (!isPlaying || template === "pure_static") {
      draw(progressRef.current);
      lastFrameTimeRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameTimeRef.current == null) {
        lastFrameTimeRef.current = now;
      }
      const dtSec = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;

      const nextP = (progressRef.current + dtSec / durationSec) % 1;
      progressRef.current = nextP;
      draw(nextP);
      setProgress(nextP);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      lastFrameTimeRef.current = null;
    };
  }, [
    loadedImages,
    template,
    durationSec,
    hookText,
    selectedPreset.subHookText,
    textStyle,
    showWatermark,
    showFilmGrain,
    showSafeZones,
    isPlaying,
  ]);

  const handleTogglePosted = (id: string) => {
    setPostedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleRestart = () => {
    progressRef.current = 0;
    setProgress(0);
    lastFrameTimeRef.current = null;
    setIsPlaying(true);
  };

  const handleScrub = (val: number) => {
    setIsPlaying(false);
    progressRef.current = val;
    setProgress(val);
  };

  const handleExportVideo = async () => {
    if (loadedImages.length === 0 || isExporting) return;
    setExportError(null);
    setBatchStatus(null);
    setIsExporting(true);
    setExportProgress(0);

    try {
      const { ext } = await exportReelVideo({
        images: loadedImages,
        template,
        durationSec,
        hookText,
        subHookText: selectedPreset.subHookText,
        textStyle,
        showWatermark,
        showFilmGrain,
        fileName: `coldfax-${selectedPreset.id}`,
        onProgress: setExportProgress,
      });
      onCopy(
        `${selectedPreset.captionEn}\n\n${selectedPreset.hashtagsEn.join(" ")}`,
        `Downloaded .${ext} (1080×1920) + copied English caption`
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Video export failed. Try Chrome or Safari."
      );
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const handleBatchExportAll = async () => {
    if (isExporting) return;
    setExportError(null);
    setIsExporting(true);
    setExportProgress(0);

    try {
      for (let i = 0; i < REEL_PRESETS.length; i++) {
        const preset = REEL_PRESETS[i];
        setBatchStatus(`Exporting ${i + 1}/${REEL_PRESETS.length}: ${preset.shortTitle}`);
        setExportProgress(0);
        const imgs = await Promise.all(preset.images.map((u) => loadImageElement(u)));
        await exportReelVideo({
          images: imgs,
          template: "pure_static",
          durationSec,
          hookText: "",
          textStyle: "tiktok_clean",
          showWatermark: false,
          showFilmGrain: false,
          fileName: `coldfax-${preset.id}`,
          onProgress: setExportProgress,
        });
        // Small gap so browser doesn't throttle consecutive downloads
        await new Promise((r) => window.setTimeout(r, 350));
      }
      onCopy(
        "",
        `All ${REEL_PRESETS.length} pure static 9:16 Reels (.${exportExt}) downloaded`
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Batch export interrupted."
      );
    } finally {
      setIsExporting(false);
      setExportProgress(0);
      setBatchStatus(null);
    }
  };

  const handleExportSchedulerCsv = () => {
    const header = [
      "Date",
      "Time CET",
      "Platform",
      "File Name",
      "Caption",
      "Hashtags",
      "Audio Note",
      "Product",
    ];
    const now = new Date();
    const rows = REEL_PRESETS.map((preset, idx) => {
      const postDate = new Date(now);
      postDate.setDate(now.getDate() + idx);
      const isoDate = postDate.toISOString().slice(0, 10);
      const timeMatch = preset.postingNote.match(/(\d{2}:\d{2})/)?.[1] ?? "19:30";
      return [
        isoDate,
        timeMatch,
        "Instagram Reels + TikTok",
        `coldfax-${preset.id}.${exportExt}`,
        preset.captionEn,
        preset.hashtagsEn.join(" "),
        preset.audioSuggestion,
        preset.shortTitle,
      ];
    });

    const csv = [header, ...rows]
      .map((r) => r.map((cell) => escapeCsvCell(cell)).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "coldfax-reels-schedule.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    onCopy("", "Scheduler CSV downloaded (Metricool / Buffer / Make.com)");
  };

  const handleExportCover = async () => {
    if (loadedImages.length === 0 || isExportingCover) return;
    setIsExportingCover(true);
    setExportError(null);
    try {
      await exportReelCoverJpg({
        images: loadedImages,
        template,
        durationSec,
        hookText,
        subHookText: selectedPreset.subHookText,
        textStyle,
        showWatermark,
        showFilmGrain,
        fileName: `coldfax-${selectedPreset.id}`,
      });
      onCopy("", "9:16 cover (.jpg) downloaded");
    } catch {
      setExportError("Failed to export 9:16 cover.");
    } finally {
      setIsExportingCover(false);
    }
  };

  const fullCaptionEn = `${selectedPreset.captionEn}\n\n${selectedPreset.hashtagsEn.join(" ")}`;
  const postedCount = postedIds.length;
  const isPureStatic = template === "pure_static";

  return (
    <div className="space-y-8">
      {/* Batch Automation Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-md border border-[#E2E2DC] bg-white p-5 sm:flex-row sm:items-center">
        <div className="max-w-xl">
          <h3 className="text-sm font-semibold text-[#111110]">
            Batch automation ({REEL_PRESETS.length} pure static 9:16 Reels · {durationSec}s each)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
            Download all {REEL_PRESETS.length} clean vertical videos (zero text, zero overlays) + a
            ready schedule CSV to bulk-queue in{" "}
            <strong className="font-medium text-[#111110]">Metricool</strong>,{" "}
            <strong className="font-medium text-[#111110]">Buffer</strong>, or{" "}
            <strong className="font-medium text-[#111110]">Make.com</strong> in
            one shot.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleBatchExportAll}
            disabled={isExporting}
            className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#111110] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {batchStatus
              ? `${batchStatus} (${exportProgress}%)`
              : `Download all ${REEL_PRESETS.length} (.${exportExt})`}
          </button>
          <button
            type="button"
            onClick={handleExportSchedulerCsv}
            className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#111110] bg-white px-4 py-2.5 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#F7F7F5]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Schedule CSV
          </button>
        </div>
      </div>

      {/* Preset Selector Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {REEL_PRESETS.map((preset) => {
          const isSelected = preset.id === selectedPreset.id;
          const isPosted = postedIds.includes(preset.id);
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`group flex cursor-pointer items-center gap-3.5 rounded-md border p-3 text-left transition-colors ${
                isSelected
                  ? "border-[#111110] bg-white"
                  : "border-[#E2E2DC] bg-white/60 hover:border-[#111110]/60 hover:bg-white"
              }`}
            >
              <div className="h-16 w-12 shrink-0 overflow-hidden rounded-sm bg-[#EAEAE5]">
                <img
                  src={preset.images[0]}
                  alt={preset.shortTitle}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-200 group-hover:scale-[1.04]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs text-[#5C5C57]">
                  <span className="font-mono font-semibold tabular-nums text-[#111110]">
                    {preset.label}
                  </span>
                  <span className="truncate">
                    {isPosted ? "Posted" : preset.badgeText}
                  </span>
                </div>
                <div className="mt-1 truncate text-sm font-semibold text-[#111110]">
                  {preset.shortTitle}
                </div>
                <div className="mt-0.5 truncate text-xs text-[#5C5C57]">
                  {preset.durationSec}s · 9:16 video
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Studio */}
      <div className="grid grid-cols-1 items-start gap-8 border-t border-[#E2E2DC] pt-8 lg:grid-cols-12">
        {/* Left: Dominant 9:16 Live Preview */}
        <div className="flex flex-col items-center lg:col-span-5">
          <div className="relative w-full max-w-[330px] overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#0E0E0D] shadow-sm">
            <canvas
              ref={canvasRef}
              width={540}
              height={960}
              className="block aspect-[9/16] w-full bg-[#0E0E0D]"
            />
            {loadingImgs && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0E0E0D]/80 text-xs font-medium text-neutral-300">
                Loading image…
              </div>
            )}
            {imgError && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0E0E0D] px-6 text-center text-xs text-red-400">
                {imgError}
              </div>
            )}
          </div>

          {!isPureStatic && (
            <div className="mt-4 flex w-full max-w-[330px] items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] bg-white text-[#111110] transition-colors hover:border-[#111110]"
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E2E2DC] bg-white text-[#111110] transition-colors hover:border-[#111110]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.005}
                value={progress}
                onChange={(e) => handleScrub(parseFloat(e.target.value))}
                aria-label="Playback position"
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-[#DEDED8] accent-[#111110]"
              />
              <span className="font-mono w-10 shrink-0 text-right text-xs tabular-nums text-[#5C5C57]">
                {(progress * durationSec).toFixed(1)}s
              </span>
            </div>
          )}

          <p className="mt-3 max-w-[330px] text-center text-xs text-[#5C5C57]">
            Native <span className="font-mono tabular-nums">1080×1920</span> (30
            fps) — zero text, zero watermark, ready to upload.
          </p>
        </div>

        {/* Right: Export & Automation Controls */}
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E2DC] pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#5C5C57]">
                <span className="font-mono font-semibold tabular-nums text-[#111110]">
                  {selectedPreset.label}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedPreset.badgeText}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {postedCount}/{REEL_PRESETS.length} posted
                </span>
              </div>
              <h3 className="font-display mt-1 text-2xl font-semibold tracking-tight text-[#111110]">
                {selectedPreset.shortTitle}
              </h3>
              <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-[#5C5C57]">
                {selectedPreset.whyItWorks}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleTogglePosted(selectedPreset.id)}
              className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
                postedIds.includes(selectedPreset.id)
                  ? "border-[#111110] bg-[#111110] text-white"
                  : "border-[#E2E2DC] bg-white text-[#111110] hover:border-[#111110]"
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              {postedIds.includes(selectedPreset.id) ? "Posted" : "Mark posted"}
            </button>
          </div>

          {/* Primary Single Export */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportVideo}
                disabled={isExporting || loadingImgs}
                className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#111110] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A27] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {isExporting
                  ? `${batchStatus ? "Batch" : "Exporting"} ${exportProgress}%…`
                  : `Download Reel (.${exportExt})`}
              </button>

              <button
                type="button"
                onClick={handleExportCover}
                disabled={isExportingCover || loadingImgs}
                className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#111110] bg-white px-4 py-3 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#F7F7F5] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ImageDown className="h-4 w-4" />
                {isExportingCover ? "Export…" : "9:16 JPG"}
              </button>
            </div>

            {isExporting && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E2DC]">
                <div
                  className="h-full bg-[#111110] transition-all duration-100"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            )}

            {exportError && (
              <p className="text-xs font-medium text-[#B91C1C]">{exportError}</p>
            )}
          </div>

          {/* Simple Controls (Pure Static Default) */}
          <div className="space-y-5 border-t border-[#E2E2DC] pt-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-semibold text-[#111110]">
                  Format
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5 rounded-md bg-[#EFEFEC] p-1">
                  {TEMPLATE_LABELS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTemplate(item.id)}
                      className={`cursor-pointer whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        template === item.id
                          ? "bg-white text-[#111110] shadow-xs"
                          : "text-[#5C5C57] hover:text-[#111110]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#111110]">
                  Duration
                </span>
                <div className="mt-2 flex gap-1 rounded-md bg-[#EFEFEC] p-1">
                  {DURATION_OPTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setDurationSec(sec)}
                      className={`flex-1 cursor-pointer whitespace-nowrap rounded px-2 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                        durationSec === sec
                          ? "bg-white text-[#111110] shadow-xs"
                          : "text-[#5C5C57] hover:text-[#111110]"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!isPureStatic && (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="reel-hook-input"
                    className="block text-xs font-semibold text-[#111110]"
                  >
                    Optional overlay text
                  </label>
                  <textarea
                    id="reel-hook-input"
                    rows={2}
                    value={hookText}
                    onChange={(e) => setHookText(e.target.value)}
                    placeholder="Leave empty for clean video"
                    className="mt-2 w-full rounded-md border border-[#E2E2DC] bg-white px-3 py-2 text-sm text-[#111110] focus:border-[#111110] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-6 text-xs text-[#111110]">
                  <div className="inline-flex gap-1 rounded-md bg-[#EFEFEC] p-1">
                    {TEXT_STYLE_LABELS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setTextStyle(st.id)}
                        className={`cursor-pointer whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                          textStyle === st.id
                            ? "bg-white text-[#111110] shadow-xs"
                            : "text-[#5C5C57] hover:text-[#111110]"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showWatermark}
                      onChange={(e) => setShowWatermark(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#111110]"
                    />
                    <span>@cold.fax tag</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showFilmGrain}
                      onChange={(e) => setShowFilmGrain(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#111110]"
                    />
                    <span>Film grain</span>
                  </label>
                </div>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#5C5C57]">
              <input
                type="checkbox"
                checked={showSafeZones}
                onChange={(e) => setShowSafeZones(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#111110]"
              />
              <span>Show IG / TikTok safe zone (preview only)</span>
            </label>
          </div>

          {/* Copy-Paste Caption & Auto-Posting Stack */}
          <div className="space-y-4 border-t border-[#E2E2DC] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-[#111110]">
                Ready English caption
              </h4>
              <button
                type="button"
                onClick={() =>
                  onCopy(fullCaptionEn, `${selectedPreset.label} caption copied`)
                }
                className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E2E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] transition-colors hover:border-[#111110]"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy caption
              </button>
            </div>

            <div className="rounded-md border border-[#E2E2DC] bg-white p-4">
              <p className="text-sm font-medium text-[#111110]">
                {selectedPreset.captionEn}
              </p>
              <p className="mt-2 font-mono text-xs text-[#5C5C57]">
                {selectedPreset.hashtagsEn.join(" ")}
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div className="border-t border-[#E2E2DC] pt-3">
                <dt className="font-semibold text-[#111110]">
                  Zero-manual posting setup
                </dt>
                <dd className="mt-1 leading-relaxed text-[#5C5C57]">
                  Download all {REEL_PRESETS.length} Reels + Schedule CSV above → upload once to{" "}
                  <strong>Metricool</strong> (free, auto-posts IG Reels &
                  TikTok) or <strong>Make.com</strong>.
                </dd>
              </div>
              <div className="border-t border-[#E2E2DC] pt-3">
                <dt className="font-semibold text-[#111110]">Posting slot</dt>
                <dd className="mt-1 leading-relaxed text-[#5C5C57]">
                  {selectedPreset.postingNote} · {selectedPreset.audioSuggestion}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Autonomous $0 GitHub Actions Auto-Poster Guide */}
      <div className="border-t border-[#E2E2DC] pt-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <h4 className="font-display text-xl font-semibold tracking-tight text-[#111110]">
              $0 Autonomous auto-posting (already built in this repo)
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5C5C57]">
              Runs 2×/day at{" "}
              <span className="font-mono tabular-nums">14:30 & 18:30 UTC</span>{" "}
              (<span className="font-mono tabular-nums">15:30 & 19:30 CET</span>
              ) on GitHub Actions free tier: converts the next tee photo into a
              pure static <span className="font-mono">1080×1920</span> H.264 MP4
              with FFmpeg, publishes to Instagram Reels, loops with cooldown,
              and auto-refreshes your 60-day Meta token monthly.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onCopy(
                JSON.stringify(
                  REEL_PRESETS.map((p) => ({
                    id: p.id,
                    image: p.images[0].replace(/^\//, ""),
                    caption: `${p.captionEn}\n\n${p.hashtagsEn.join(" ")}`,
                    durationSec: p.durationSec,
                    posted: false,
                    postCount: 0,
                    postedAt: null,
                    igMediaId: null,
                  })),
                  null,
                  2
                ),
                "automation/queue.json copied"
              )
            }
            className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#111110] bg-white px-3.5 py-2 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#111110] hover:text-white"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy queue.json
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-4">
          <div className="border-t border-[#E2E2DC] pt-3">
            <div className="text-xs font-semibold text-[#111110]">
              1. Push to a public GitHub repo
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
              Sync this app to a free <strong>public</strong> GitHub repo so
              Meta can fetch the staged MP4 over HTTPS. All secrets stay private.
            </p>
          </div>
          <div className="border-t border-[#E2E2DC] pt-3">
            <div className="text-xs font-semibold text-[#111110]">
              2. Create a free Meta App
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
              At <strong>developers.facebook.com</strong>, grab your{" "}
              <span className="font-mono">IG_USER_ID</span> and a 60-day{" "}
              <span className="font-mono">IG_ACCESS_TOKEN</span> with{" "}
              <span className="font-mono">instagram_content_publish</span>.
            </p>
          </div>
          <div className="border-t border-[#E2E2DC] pt-3">
            <div className="text-xs font-semibold text-[#111110]">
              3. Add GitHub Secrets
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
              Required: <span className="font-mono">IG_USER_ID</span> and{" "}
              <span className="font-mono">IG_ACCESS_TOKEN</span>. Optional for
              monthly auto-refresh & alerts:{" "}
              <span className="font-mono">META_APP_ID</span>,{" "}
              <span className="font-mono">META_APP_SECRET</span>,{" "}
              <span className="font-mono">GH_PAT</span>,{" "}
              <span className="font-mono">DISCORD_WEBHOOK_URL</span>.
            </p>
          </div>
          <div className="border-t border-[#E2E2DC] pt-3">
            <div className="text-xs font-semibold text-[#111110]">
              4. Dry-run once, then hands-off
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#5C5C57]">
              Run <strong>Actions → Auto-Post Instagram Reel</strong> with{" "}
              <span className="font-mono">dry_run=true</span> first. Full guide
              is in <span className="font-mono">automation/README.md</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
