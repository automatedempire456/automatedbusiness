import type { ReelTemplate, ReelTextStyle } from "../data/reelPresets";

export interface ReelRenderOptions {
  images: HTMLImageElement[];
  template: ReelTemplate;
  durationSec: number;
  hookText: string;
  subHookText?: string;
  textStyle: ReelTextStyle;
  showWatermark: boolean;
  showFilmGrain: boolean;
  showSafeZones?: boolean;
  width: number;
  height: number;
}

const GRAIN_SIZE = 192;
let cachedGrainCanvas: HTMLCanvasElement | null = null;

function getGrainPatternCanvas(): HTMLCanvasElement {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const c = document.createElement("canvas");
  c.width = GRAIN_SIZE;
  c.height = GRAIN_SIZE;
  const g = c.getContext("2d");
  if (g) {
    const img = g.createImageData(GRAIN_SIZE, GRAIN_SIZE);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 28; // subtle organic texture
    }
    g.putImageData(img, 0, 0);
  }
  cachedGrainCanvas = c;
  return c;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Impossibile caricare ${src}`));
    img.src = src;
  });
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function easeInOutQuad(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5 ? 2 * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number,
  scale: number,
  offsetYFrac: number = 0
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = cw / Math.max(1, ch);

  let baseW = cw;
  let baseH = ch;
  if (imgRatio > canvasRatio) {
    baseH = ch;
    baseW = ch * imgRatio;
  } else {
    baseW = cw;
    baseH = cw / imgRatio;
  }

  const drawW = baseW * scale;
  const drawH = baseH * scale;
  const maxOffsetY = Math.max(0, (drawH - ch) / 2);
  const x = (cw - drawW) / 2;
  const y = (ch - drawH) / 2 + offsetYFrac * maxOffsetY;

  ctx.drawImage(img, x, y, drawW, drawH);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign = "center"
) {
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  ctx.textAlign = align;
  lines.forEach((line, idx) => {
    if (line) {
      ctx.fillText(line, cx, startY + idx * lineHeight);
    }
  });
  return lines.length;
}

/**
 * Draws a single frame of a 9:16 vertical Reel at normalized progress p in [0, 1].
 */
export function renderReelFrame(
  ctx: CanvasRenderingContext2D,
  progress: number,
  opts: ReelRenderOptions
) {
  const {
    images,
    template,
    durationSec,
    hookText,
    subHookText,
    textStyle,
    showWatermark,
    showFilmGrain,
    showSafeZones = false,
    width: W,
    height: H,
  } = opts;

  const p = Math.max(0, Math.min(1, progress));
  const tSec = p * durationSec;
  const scaleFactor = W / 1080;

  ctx.save();
  ctx.fillStyle = "#0E0E0D";
  ctx.fillRect(0, 0, W, H);

  const safeImg = images[0];
  if (!safeImg) {
    ctx.restore();
    return;
  }

  // Pure static mode: just the unaltered 9:16 photo turned into a video Reel.
  // Zero text, zero scrims, zero grain, zero watermark, zero progress bar.
  if (template === "pure_static") {
    drawImageCover(ctx, safeImg, W, H, 1, 0);
    if (showSafeZones) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = Math.max(1, 2 * scaleFactor);
      ctx.setLineDash([8 * scaleFactor, 8 * scaleFactor]);
      ctx.strokeRect(W * 0.06, H * 0.11, W * 0.78, H * 0.72);
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Track whether we're on the black opening card of split_hook
  const splitCutFrac = 0.2; // first ~1.2s of a 6s reel
  const inSplitIntro = template === "split_hook" && p < splitCutFrac;

  if (inSplitIntro) {
    // Clean deadpan black opening card with high-retention hook
    ctx.fillStyle = "#0C0C0B";
    ctx.fillRect(0, 0, W, H);

    // Subtle film grain on black intro so it feels organic
    if (showFilmGrain) {
      const grain = getGrainPatternCanvas();
      ctx.save();
      ctx.globalAlpha = 0.16;
      const shiftX = Math.floor((tSec * 29) % GRAIN_SIZE);
      const shiftY = Math.floor((tSec * 43) % GRAIN_SIZE);
      for (let gx = -shiftX; gx < W; gx += GRAIN_SIZE) {
        for (let gy = -shiftY; gy < H; gy += GRAIN_SIZE) {
          ctx.drawImage(grain, gx, gy);
        }
      }
      ctx.restore();
    }

    const enterAlpha = easeOutCubic(p / 0.05);
    const enterY = (1 - enterAlpha) * 28 * scaleFactor;
    ctx.save();
    ctx.globalAlpha = enterAlpha;
    ctx.fillStyle = "#F4F2EC";
    const fontSize = Math.round(
      (textStyle === "editorial_serif" ? 84 : 76) * scaleFactor
    );
    ctx.font =
      textStyle === "editorial_serif"
        ? `700 ${fontSize}px "PT Serif", Georgia, serif`
        : `700 ${fontSize}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textBaseline = "middle";
    const lines = hookText.split("\n").filter(Boolean);
    const lineH = fontSize * 1.18;
    const totalH = (lines.length - 1) * lineH;
    drawWrappedText(
      ctx,
      hookText,
      W / 2,
      H * 0.46 - totalH / 2 + enterY,
      W * 0.84,
      lineH
    );

    // Subtle micro timing cue below intro text
    const dotProgress = Math.min(1, p / splitCutFrac);
    const barW = 140 * scaleFactor;
    const barH = Math.max(2, 4 * scaleFactor);
    const barX = (W - barW) / 2;
    const barY = H * 0.61;
    ctx.fillStyle = "rgba(244, 242, 236, 0.2)";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = "#F4F2EC";
    ctx.fillRect(barX, barY, barW * dotProgress, barH);
    ctx.restore();
  } else {
    // Photo / video-style background motion
    let activeImg = safeImg;
    let imgScale = 1.03;
    let offsetYFrac = 0;
    let flashAlpha = 0;
    let activeSlideIndex = 0;

    if (template === "slow_zoom") {
      // Smooth continuous Ken Burns zoom (never static)
      imgScale = 1.02 + easeInOutQuad(p) * 0.14;
      offsetYFrac = -0.18 + p * 0.18;
    } else if (template === "pan_reveal") {
      // Smooth downward reveal onto the back print
      const ease = easeInOutQuad(p);
      imgScale = 1.18 - ease * 0.12;
      offsetYFrac = 0.72 - ease * 1.15;
    } else if (template === "split_hook") {
      // Punchy zoom-out settle right after cut, then slow push
      const localP = (p - splitCutFrac) / (1 - splitCutFrac);
      const punch = localP < 0.08 ? 1.14 - easeOutCubic(localP / 0.08) * 0.09 : 1.05 + (localP - 0.08) * 0.09;
      imgScale = punch;
      offsetYFrac = -0.06 + localP * 0.06;
      if (localP < 0.04) {
        flashAlpha = (1 - localP / 0.04) * 0.35;
      }
    } else if (template === "flash_cut") {
      const count = Math.max(1, images.length);
      const rawIdx = Math.floor(p * count);
      activeSlideIndex = Math.min(count - 1, rawIdx);
      activeImg = images[activeSlideIndex] || safeImg;
      const slideP = p * count - activeSlideIndex;
      // Subtle punch zoom per slide
      imgScale = 1.04 + slideP * 0.09;
      offsetYFrac = (activeSlideIndex % 2 === 0 ? -1 : 1) * (0.12 - slideP * 0.24);
      // Fast crisp shutter flash at each cut
      if (activeSlideIndex > 0 && slideP < 0.09) {
        flashAlpha = (1 - slideP / 0.09) * 0.45;
      }
    }

    drawImageCover(ctx, activeImg, W, H, imgScale, offsetYFrac);

    // Subtle film grain overlay for organic candid video texture
    if (showFilmGrain) {
      const grain = getGrainPatternCanvas();
      ctx.save();
      ctx.globalAlpha = 0.14;
      const shiftX = Math.floor((tSec * 37) % GRAIN_SIZE);
      const shiftY = Math.floor((tSec * 53) % GRAIN_SIZE);
      for (let gx = -shiftX; gx < W; gx += GRAIN_SIZE) {
        for (let gy = -shiftY; gy < H; gy += GRAIN_SIZE) {
          ctx.drawImage(grain, gx, gy);
        }
      }
      ctx.restore();
    }

    // Measured contrast scrims at top & bottom (keeps center print crisp)
    const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.38);
    topGrad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
    topGrad.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
    topGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, H * 0.38);

    const botGrad = ctx.createLinearGradient(0, H * 0.68, 0, H);
    botGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    botGrad.addColorStop(0.6, "rgba(0, 0, 0, 0.32)");
    botGrad.addColorStop(1, "rgba(0, 0, 0, 0.68)");
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);

    // Fast shutter cut flash
    if (flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Top hook overlay (skipped on split_hook reveal so the tee hits pure & clean)
    if (template !== "split_hook" && hookText.trim()) {
      const hookEnter = easeOutCubic(Math.min(1, p / 0.08));
      const slideY = (1 - hookEnter) * 18 * scaleFactor;
      ctx.save();
      ctx.globalAlpha = hookEnter;
      const fontSize = Math.round(
        (textStyle === "editorial_serif" ? 64 : 62) * scaleFactor
      );
      ctx.font =
        textStyle === "editorial_serif"
          ? `700 ${fontSize}px "PT Serif", Georgia, serif`
          : `700 ${fontSize}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textBaseline = "top";

      // Clean shadow so text is ultra-legible like native TikTok/IG POV overlay
      ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
      ctx.shadowBlur = 18 * scaleFactor;
      ctx.shadowOffsetY = 3 * scaleFactor;
      ctx.fillStyle = "#FFFFFF";

      drawWrappedText(
        ctx,
        hookText,
        W / 2,
        H * 0.135 + slideY,
        W * 0.84,
        fontSize * 1.2
      );
      ctx.restore();
    }

    // Number counter for multi-tee flash cuts (e.g. "01 / 03" in clean mono)
    if (template === "flash_cut" && images.length > 1) {
      const numStr = `${activeSlideIndex + 1} / ${images.length}`;
      ctx.save();
      const numSize = Math.round(42 * scaleFactor);
      ctx.font = `600 ${numSize}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
      ctx.shadowBlur = 14 * scaleFactor;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(numStr, W / 2, H * 0.79);

      if (subHookText && subHookText !== "1 / 2 / 3") {
        const subSize = Math.round(32 * scaleFactor);
        ctx.font = `500 ${subSize}px "DM Sans", sans-serif`;
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.fillText(subHookText, W / 2, H * 0.832);
      }
      ctx.restore();
    } else if (template === "split_hook" && subHookText?.trim()) {
      ctx.save();
      const subSize = Math.round(36 * scaleFactor);
      ctx.font = `600 ${subSize}px "DM Sans", sans-serif`;
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 12 * scaleFactor;
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillText(subHookText, W / 2, H * 0.8);
      ctx.restore();
    }

    // Subtle handle watermark inside IG/TikTok safe zone
    if (showWatermark) {
      ctx.save();
      const wmSize = Math.round(30 * scaleFactor);
      ctx.font = `700 ${wmSize}px "PT Serif", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255, 255, 255, 0.74)";
      ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
      ctx.shadowBlur = 10 * scaleFactor;
      ctx.fillText("@cold.fax", W / 2, H * 0.875);
      ctx.restore();
    }
  }

  // Optional subtle progress hairline at very top (clean visual beat)
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.fillRect(0, 0, W, Math.max(2, 4 * scaleFactor));
  ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
  ctx.fillRect(0, 0, W * p, Math.max(2, 4 * scaleFactor));

  // Optional preview-only safe-zone guide (never drawn on exported video!)
  if (showSafeZones) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = Math.max(1, 2 * scaleFactor);
    ctx.setLineDash([8 * scaleFactor, 8 * scaleFactor]);
    // IG/TikTok right rail & bottom caption area
    ctx.strokeRect(
      W * 0.06,
      H * 0.11,
      W * 0.78,
      H * 0.72
    );
    ctx.setLineDash([]);
    const lblSize = Math.round(24 * scaleFactor);
    ctx.font = `600 ${lblSize}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.textAlign = "left";
    ctx.fillText("SAFE ZONE IG / TIKTOK", W * 0.075, H * 0.105);
    ctx.restore();
  }

  ctx.restore();
}

function pickSupportedMimeType(): { mimeType: string; ext: "mp4" | "webm" } {
  if (typeof MediaRecorder === "undefined") {
    return { mimeType: "", ext: "webm" };
  }
  const candidates: { mimeType: string; ext: "mp4" | "webm" }[] = [
    { mimeType: "video/mp4;codecs=avc1.42E01E", ext: "mp4" },
    { mimeType: "video/mp4", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
    } catch {
      // keep trying
    }
  }
  return { mimeType: "", ext: "webm" };
}

export function getBestReelExportFormat(): "mp4" | "webm" {
  return pickSupportedMimeType().ext;
}

/**
 * Exports a real 1080×1920 vertical video Reel using Canvas captureStream + MediaRecorder.
 */
export async function exportReelVideo(
  opts: Omit<ReelRenderOptions, "width" | "height" | "showSafeZones"> & {
    fileName: string;
    onProgress?: (pct: number) => void;
  }
): Promise<{ ext: "mp4" | "webm"; blob: Blob }> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Il browser non supporta la registrazione video diretta.");
  }

  // Ensure editorial fonts are loaded before drawing to canvas
  try {
    await Promise.all([
      document.fonts.load('700 72px "PT Serif"'),
      document.fonts.load('700 72px "DM Sans"'),
      document.fonts.load('600 42px "IBM Plex Mono"'),
    ]);
  } catch {
    // proceed with loaded fallback fonts
  }

  const W = 1080;
  const H = 1920;
  const fps = 30;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D non disponibile.");

  const { mimeType, ext } = pickSupportedMimeType();
  const stream = canvas.captureStream(fps);
  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 6_500_000,
    ...(mimeType ? { mimeType } : {}),
  };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, recorderOptions);
  } catch {
    recorder = new MediaRecorder(stream);
  }

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(
        new Blob(chunks, {
          type: recorder.mimeType || mimeType || "video/webm",
        })
      );
    };
    recorder.onerror = () => reject(new Error("Errore durante la registrazione del Reel."));
  });

  const renderOpts: ReelRenderOptions = {
    ...opts,
    width: W,
    height: H,
    showSafeZones: false,
  };

  // Prime frame 0 before starting recorder so thumbnails & start frames are crisp
  renderReelFrame(ctx, 0, renderOpts);
  recorder.start(100);

  const totalMs = opts.durationSec * 1000;
  const startTime = performance.now();

  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalMs);
      renderReelFrame(ctx, progress, renderOpts);
      opts.onProgress?.(Math.round(progress * 100));

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        // Hold final frame slightly so recorder flushes cleanly
        window.setTimeout(() => resolve(), 120);
      }
    };
    requestAnimationFrame(step);
  });

  if (recorder.state !== "inactive") {
    recorder.stop();
  }
  stream.getTracks().forEach((t) => t.stop());

  const blob = await stopped;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${opts.fileName}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  return { ext, blob };
}

/**
 * Exports a crisp 1080×1920 vertical cover image (.jpg) ready for IG Reels / TikTok cover.
 */
export async function exportReelCoverJpg(
  opts: Omit<ReelRenderOptions, "width" | "height" | "showSafeZones"> & {
    fileName: string;
    frameProgress?: number;
  }
): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('700 72px "PT Serif"'),
      document.fonts.load('700 72px "DM Sans"'),
    ]);
  } catch {
    // ignore
  }

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D non disponibile.");

  const coverProgress =
    opts.frameProgress ?? (opts.template === "split_hook" ? 0.45 : 0.25);

  renderReelFrame(ctx, coverProgress, {
    ...opts,
    width: 1080,
    height: 1920,
    showSafeZones: false,
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.94)
  );
  if (!blob) throw new Error("Impossibile esportare la cover.");

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${opts.fileName}-cover.jpg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
