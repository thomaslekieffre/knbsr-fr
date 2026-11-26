/**
 * Export PNG d'une tier list : dessin canvas côté client, sans dépendance.
 * `computeLayout` est pure (testée) ; `renderTierlistPng` dessine et ne tourne que dans le navigateur.
 */
import { shortName } from "./home.ts";
import { TIERS } from "./types.ts";
import type { TierSlugs } from "./tierScope.ts";

export const IMG = { width: 1200, pad: 24, head: 112, foot: 54, label: 120, tileW: 100, tileH: 120, gap: 10, minRow: 140 } as const;

export type RowLayout = { y: number; h: number; cols: number; rows: number };
/** Colonnes par ligne et hauteurs : chaque rang s'étire sur autant de lignes de vignettes que nécessaire. */
export function computeLayout(counts: number[]): { rows: RowLayout[]; height: number; cols: number } {
  const inner = IMG.width - IMG.pad * 2 - IMG.label - IMG.gap;
  const cols = Math.max(1, Math.floor((inner + IMG.gap) / (IMG.tileW + IMG.gap)));
  let y = IMG.head;
  const rows = counts.map((n) => {
    const lines = Math.max(1, Math.ceil(n / cols));
    const h = Math.max(IMG.minRow, lines * (IMG.tileH + IMG.gap) + IMG.gap);
    const r = { y, h, cols, rows: lines };
    y += h + IMG.gap;
    return r;
  });
  return { rows, height: y + IMG.foot, cols };
}

export type ImgPlayer = { slug: string; name: string; hasPortrait?: boolean };
export type ImgTexts = { title: string; subtitle: string; empty: string; footer: string };
const COLORS: Record<string, [string, string]> = { S: ["#e8770a", "#c85a00"], A: ["#e5565b", "#c63238"], B: ["#a05be0", "#7f37c4"], C: ["#2796d6", "#146fa6"], D: ["#32b366", "#1a8546"] };

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const roundRect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

/** Dessine la liste (portraits servis par le site, même origine : canvas non « taché ») et renvoie un PNG. */
export async function renderTierlistPng(tiers: TierSlugs, players: Record<string, ImgPlayer>, texts: ImgTexts, scale = 1): Promise<Blob> {
  const counts = TIERS.map((k) => tiers[k].filter((s) => players[s]).length);
  const layout = computeLayout(counts);
  const canvas = document.createElement("canvas");
  canvas.width = IMG.width * scale;
  canvas.height = layout.height * scale;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("canvas indisponible");
  c.scale(scale, scale);
  const font = (w: number, s: number, italic = false) => `${italic ? "italic " : ""}${w} ${s}px system-ui, -apple-system, "Segoe UI", sans-serif`;

  const imgs = new Map<string, HTMLImageElement | null>();
  await Promise.all(TIERS.flatMap((k) => tiers[k]).filter((s) => players[s]?.hasPortrait).map(async (s) => { imgs.set(s, await loadImage(`/portraits/${s}.png`)); }));

  c.fillStyle = "#e6eefa";
  c.fillRect(0, 0, IMG.width, layout.height);
  // En-tête
  const g = c.createLinearGradient(0, 0, IMG.width, 0);
  g.addColorStop(0, "#17418f");
  g.addColorStop(1, "#2a78f0");
  c.fillStyle = g;
  c.fillRect(0, 0, IMG.width, IMG.head - 12);
  c.fillStyle = "#fff";
  c.textBaseline = "alphabetic";
  c.font = font(900, 44, true);
  c.fillText(texts.title, IMG.pad, 58, IMG.width - IMG.pad * 2);
  c.font = font(700, 24);
  c.fillText(texts.subtitle, IMG.pad, 92, IMG.width - IMG.pad * 2);

  TIERS.forEach((k, i) => {
    const r = layout.rows[i];
    c.fillStyle = "#fff";
    roundRect(c, IMG.pad, r.y, IMG.width - IMG.pad * 2, r.h, 16);
    c.fill();
    const [c1, c2] = COLORS[k];
    const lg = c.createLinearGradient(0, r.y, 0, r.y + r.h);
    lg.addColorStop(0, c1);
    lg.addColorStop(1, c2);
    c.save();
    roundRect(c, IMG.pad, r.y, IMG.width - IMG.pad * 2, r.h, 16);
    c.clip();
    c.fillStyle = lg;
    c.beginPath();
    c.moveTo(IMG.pad, r.y);
    c.lineTo(IMG.pad + IMG.label, r.y);
    c.lineTo(IMG.pad + IMG.label * 0.86, r.y + r.h);
    c.lineTo(IMG.pad, r.y + r.h);
    c.closePath();
    c.fill();
    c.restore();
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.font = font(900, 72, true);
    c.fillText(k, IMG.pad + IMG.label / 2 - 6, r.y + r.h / 2 + 25);
    c.textAlign = "left";

    const list = tiers[k].filter((s) => players[s]);
    if (list.length === 0) {
      c.fillStyle = "#4f5c79";
      c.font = font(700, 18);
      c.fillText(texts.empty, IMG.pad + IMG.label + IMG.gap, r.y + r.h / 2 + 6);
    }
    list.forEach((slug, n) => {
      const x = IMG.pad + IMG.label + IMG.gap + (n % r.cols) * (IMG.tileW + IMG.gap);
      const y = r.y + IMG.gap + Math.floor(n / r.cols) * (IMG.tileH + IMG.gap);
      c.save();
      roundRect(c, x, y, IMG.tileW, IMG.tileH, 10);
      c.clip();
      c.fillStyle = "#2a2f45";
      c.fillRect(x, y, IMG.tileW, IMG.tileH);
      const im = imgs.get(slug);
      if (im) {
        // fond de tuile (le portrait est détouré), puis le joueur calé en bas (« contain »)
        const bg = c.createLinearGradient(0, y, 0, y + IMG.tileH);
        bg.addColorStop(0, "#d6e6fb");
        bg.addColorStop(1, "#9fc2ee");
        c.fillStyle = bg;
        c.fillRect(x, y, IMG.tileW, IMG.tileH);
        const k = Math.min(IMG.tileW / im.width, IMG.tileH / im.height);
        const dw = im.width * k, dh = im.height * k;
        c.drawImage(im, x + (IMG.tileW - dw) / 2, y + IMG.tileH - dh, dw, dh);
      }
      const shade = c.createLinearGradient(0, y + IMG.tileH - 34, 0, y + IMG.tileH);
      shade.addColorStop(0, "rgba(10,16,36,0)");
      shade.addColorStop(1, "rgba(10,16,36,.95)");
      c.fillStyle = shade;
      c.fillRect(x, y + IMG.tileH - 34, IMG.tileW, 34);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = font(800, 14);
      c.fillText(shortName(players[slug].name), x + IMG.tileW / 2, y + IMG.tileH - 7, IMG.tileW - 8);
      c.textAlign = "left";
      c.restore();
      c.strokeStyle = "#fff";
      c.lineWidth = 3;
      roundRect(c, x, y, IMG.tileW, IMG.tileH, 10);
      c.stroke();
    });
  });

  c.fillStyle = "#4f5c79";
  c.font = font(700, 18);
  c.fillText(texts.footer, IMG.pad, layout.height - 20, IMG.width - IMG.pad * 2);

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("export impossible"))), "image/png"));
}
