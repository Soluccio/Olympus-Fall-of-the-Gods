// Imported, locally stored pixel-art sprite atlas (Eldiran / OpenGameArt, CC0).
// Art frames are intentionally separate from entity physics: their 32px cells
// do not change game radii, feet anchors, collisions or weapon reach.
import type { DecorItem } from "./types";
import type { Dir } from "./sprites";

const CELL = 32;
const PITCH = 32;
const ROWS: Record<string, number> = {
  // The protagonist uses the gold-helmeted, shield-bearing hoplite row.
  player: 15,
  skeleton: 8,
  skeleton_archer: 7,
  imp: 14,
  bronze: 3,
  satyr: 2,
  guardian: 1,
  gorgon: 17,
  sentinel: 16,
  hoplite: 12,
  priest: 5,
  angel: 18,
};

const cache = new Map<string, HTMLCanvasElement>();
const source = new Image();
source.decoding = "async";
source.src = "/assets/characters/eldiran-rpg-characters.png";
let cleanedAtlas: HTMLCanvasElement | null = null;

function atlas(): HTMLCanvasElement | null {
  if (cleanedAtlas) return cleanedAtlas;
  if (!source.complete || source.naturalWidth < CELL * 12) return null;
  const canvas = document.createElement("canvas");
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  // The original OGA sheet uses flat magenta as its transparency key.
  for (let i = 0; i < pixels.data.length; i += 4) {
    if (pixels.data[i] > 220 && pixels.data[i + 1] < 70 && pixels.data[i + 2] > 220) {
      pixels.data[i + 3] = 0;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  cleanedAtlas = canvas;
  return canvas;
}

const TILE_PITCH = 17; // Kenney atlas: 16px cells separated by one pixel.
const tileSource = new Image();
tileSource.decoding = "async";
tileSource.src = "/assets/tiles/kenney-roguelike-dungeon.png";
const tileCache = new Map<string, HTMLCanvasElement>();

function tileCell(col: number, row: number): HTMLCanvasElement | null {
  if (!tileSource.complete || !tileSource.naturalWidth) return null;
  const key = `${col}:${row}`;
  const cached = tileCache.get(key);
  if (cached) return cached;
  const cell = document.createElement("canvas");
  cell.width = 16;
  cell.height = 16;
  const ctx = cell.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tileSource, col * TILE_PITCH, row * TILE_PITCH, 16, 16, 0, 0, 16, 16);
  tileCache.set(key, cell);
  return cell;
}

const DECOR_CELLS: Record<string, [number, number, number, number]> = {
  rubble: [1, 2, 30, 26],
  rubble_m: [1, 2, 30, 26],
  skull: [3, 2, 28, 28],
  mushroom: [0, 3, 30, 28],
  plant: [5, 3, 24, 34],
  flower: [4, 3, 24, 28],
  column: [0, 5, 38, 44],
};

export const EnvironmentAssets = {
  get ready(): boolean {
    return tileSource.complete && tileSource.naturalWidth > 0;
  },

  drawDecor(ctx: CanvasRenderingContext2D, decor: DecorItem): boolean {
    const spec = DECOR_CELLS[decor.kind];
    if (!spec) return false;
    const [col, row, w, h] = spec;
    const image = tileCell(col, row);
    if (!image) return false;
    ctx.save();
    ctx.translate(decor.x, decor.y);
    ctx.scale(decor.scale, decor.scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, -w / 2, -h + 5, w, h);
    ctx.restore();
    return true;
  },

  drawFloorTexture(ctx: CanvasRenderingContext2D, x: number, y: number, theme: string, seed: number): void {
    if ((seed & 7) > 2) return;
    const image = tileCell(8 + (Math.abs(seed) % 4), theme === "crete" ? 7 : theme === "tartarus" ? 3 : 10);
    if (!image) return;
    ctx.save();
    ctx.globalAlpha = theme === "tartarus" ? 0.2 : 0.14;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, x, y, 32, 32);
    ctx.restore();
  },
};

export const CharacterAssets = {
  supports(name: string): boolean {
    return name in ROWS;
  },

  frame(name: string, dir: Dir, frame: number, flash: boolean): HTMLCanvasElement | null {
    const row = ROWS[name];
    if (row === undefined) return null;
    const key = `${name}:${dir}:${frame}:${flash ? 1 : 0}`;
    const cached = cache.get(key);
    if (cached) return cached;
    const image = atlas();
    if (!image) return null;

    // Eldiran's sheet groups four front/back walk poses and three side poses
    // in each row. Some specialist rows only provide a single side pose.
    const col = dir === "down" ? frame % 4 : dir === "up" ? 4 + (frame % 4) : row < 11 ? 8 + (frame % 3) : 8;
    const canvas = document.createElement("canvas");
    canvas.width = CELL;
    canvas.height = CELL;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, col * PITCH, row * PITCH, CELL, CELL, 0, 0, CELL, CELL);
    if (flash) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(0, 0, CELL, CELL);
      ctx.globalCompositeOperation = "source-over";
    }
    cache.set(key, canvas);
    return canvas;
  },
};
