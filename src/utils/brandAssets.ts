export const BRAND_BANNER_DESKTOP_SRC =
  "/src/assets/images/coldfax_banner_desktop_1797958195580.jpg";
export const BRAND_BANNER_STUDIO_SRC =
  "/src/assets/images/coldfax_banner_studio_1797958197047.jpg";
export const BRAND_BANNER_MOBILE_SRC =
  "/src/assets/images/bestseller_01_flirting_1797975043563.jpg";

async function ensureBrandFonts(): Promise<void> {
  try {
    if (document.fonts?.load) {
      await Promise.all([
        document.fonts.load('italic 700 120px "Playfair Display"'),
        document.fonts.load('normal 700 120px "Playfair Display"'),
        document.fonts.load('italic 700 120px "PT Serif"'),
        document.fonts.load('normal 500 40px "DM Sans"'),
      ]);
    }
    await document.fonts?.ready;
  } catch {
    // Fallback gracefully
  }
}

async function loadImageSafe(src: string): Promise<HTMLImageElement> {
  const res = await fetch(src, { credentials: "same-origin" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Immagine non decodificabile"));
      img.src = objUrl;
    });
    return img;
  } finally {
    // Revoke after a tick so canvas draw completes cleanly
    window.setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
  }
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  focusY = 0.5
): void {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = w / h;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  let sx = 0;
  let sy = 0;
  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) * focusY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

async function saveCanvasPng(
  canvas: HTMLCanvasElement,
  filename: string
): Promise<void> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Esportazione PNG fallita"))),
      "image/png"
    );
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * 1080x1080 Profile Picture / Store Logo ("ColdFax" italic serif on solid black or white)
 */
export async function downloadProfileAvatarPng(
  variant: "dark" | "light" = "dark"
): Promise<void> {
  await ensureBrandFonts();
  const size = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = variant === "dark" ? "#0B0B0C" : "#F7F7F5";
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = variant === "dark" ? "#F7F7F5" : "#111110";
  ctx.font = 'italic 700 218px "PT Serif", "Playfair Display", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ColdFax", size / 2, size / 2 + 8);

  await saveCanvasPng(
    canvas,
    variant === "dark" ? "coldfax-logo-nero-1080.png" : "coldfax-logo-bianco-1080.png"
  );
}

/**
 * 1080x1080 IG Story Highlight Cover ("Shop", "Drops", "Fit", "FAQ")
 */
export async function downloadHighlightCoverPng(label: string): Promise<void> {
  await ensureBrandFonts();
  const size = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#0B0B0C";
  ctx.fillRect(0, 0, size, size);

  // Subtle thin inner ring
  ctx.strokeStyle = "rgba(247,247,245,0.2)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 410, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#F7F7F5";
  ctx.font = 'italic 700 185px "PT Serif", "Playfair Display", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, size / 2, size / 2 + 8);

  await saveCanvasPng(
    canvas,
    `coldfax-highlight-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`
  );
}

/**
 * 1920x860 Desktop Hero Banner with text overlaid cleanly in the dark left negative space
 */
export async function downloadDesktopHeroBannerPng(): Promise<void> {
  await ensureBrandFonts();
  const img = await loadImageSafe(BRAND_BANNER_DESKTOP_SRC);
  const w = 1920;
  const h = 860;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  drawCover(ctx, img, w, h, 0.36);

  // Measured contrast scrim on left half only
  const grad = ctx.createLinearGradient(0, 0, w * 0.62, 0);
  grad.addColorStop(0, "rgba(11,11,12,0.88)");
  grad.addColorStop(0.6, "rgba(11,11,12,0.55)");
  grad.addColorStop(1, "rgba(11,11,12,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(247,247,245,0.72)";
  ctx.font = '500 26px "DM Sans", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("DROP 01  ·  HEAVYWEIGHT 240 G/M²", 120, 235);

  ctx.fillStyle = "#F7F7F5";
  ctx.font = 'italic 700 164px "PT Serif", "Playfair Display", Georgia, serif';
  ctx.fillText("cold.fax", 116, 285);

  ctx.fillStyle = "#EAEAE5";
  ctx.font = '400 42px "DM Sans", sans-serif';
  ctx.fillText("Wear your thoughts.", 122, 485);

  ctx.fillStyle = "rgba(247,247,245,0.75)";
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText("Bundle 2 magliette -€10  ·  Spedizione UE 3–5 giorni", 122, 565);

  await saveCanvasPng(canvas, "coldfax-banner-desktop-1920x860.png");
}

/**
 * 1920x860 Secondary Studio / Collection Banner with centered matte ink wordmark
 */
export async function downloadStudioBannerPng(): Promise<void> {
  await ensureBrandFonts();
  const img = await loadImageSafe(BRAND_BANNER_STUDIO_SRC);
  const w = 1920;
  const h = 860;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  drawCover(ctx, img, w, h, 0.5);

  // Very gentle center brightening for crisp dark serif legibility
  const radial = ctx.createRadialGradient(
    w / 2,
    h / 2,
    60,
    w / 2,
    h / 2,
    460
  );
  radial.addColorStop(0, "rgba(247,247,245,0.76)");
  radial.addColorStop(1, "rgba(247,247,245,0)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#111110";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = 'italic 700 124px "PT Serif", "Playfair Display", Georgia, serif';
  ctx.fillText("ColdFax", w / 2, h / 2 - 22);

  ctx.fillStyle = "#3E3E3A";
  ctx.font = '500 28px "DM Sans", sans-serif';
  ctx.fillText("Unisex boxy oversize · Stampa DTG opaca", w / 2, h / 2 + 66);

  await saveCanvasPng(canvas, "coldfax-banner-collezione-1920x860.png");
}

/**
 * 1080x1350 Mobile Hero Banner (4:5 vertical for Fourthwall mobile, Stories, Pin)
 */
export async function downloadMobileHeroBannerPng(): Promise<void> {
  await ensureBrandFonts();
  const img = await loadImageSafe(BRAND_BANNER_MOBILE_SRC);
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  drawCover(ctx, img, w, h, 0.35);

  const grad = ctx.createLinearGradient(0, h * 0.52, 0, h);
  grad.addColorStop(0, "rgba(11,11,12,0)");
  grad.addColorStop(0.55, "rgba(11,11,12,0.72)");
  grad.addColorStop(1, "rgba(11,11,12,0.92)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#F7F7F5";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = 'italic 700 128px "PT Serif", "Playfair Display", Georgia, serif';
  ctx.fillText("cold.fax", w / 2, 1020);

  ctx.fillStyle = "#E5E5DF";
  ctx.font = '400 36px "DM Sans", sans-serif';
  ctx.fillText("Wear your thoughts.  ·  coldfax.shop", w / 2, 1175);

  await saveCanvasPng(canvas, "coldfax-banner-mobile-1080x1350.png");
}
