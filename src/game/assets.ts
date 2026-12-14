declare const __OLYMPUS_ART__: Record<string, string>;
// Imported, locally stored pixel-art sprite atlas (Eldiran / OpenGameArt, CC0).
// Art frames are intentionally separate from entity physics: their 32px cells
// do not change game radii, feet anchors, collisions or weapon reach.
import type { DecorItem } from "./types";
import type { Dir } from "./sprites";

const CELL = 32;
const PITCH = 32;
const ROWS: Record<string, number> = {
  // Knight with a complete side cycle, recolored bronze below.
  player: 4,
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
source.src = __OLYMPUS_ART__["characters/eldiran-rpg-characters.png"];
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
  // Preserve the original ramps and outlines in the knight's armor.
  const data = pixels.data;
  for (let i = ROWS.player * CELL * canvas.width * 4; i < (ROWS.player + 1) * CELL * canvas.width * 4; i += 4) {
    if (!data[i+3] || data[i+2] <= data[i]+12) continue;
    const v = data[i+1];
    data[i] = v * 1.29;
    data[i+1] = v * .94;
    data[i+2] = v * .53;
  }
  ctx.putImageData(pixels, 0, 0);
  cleanedAtlas = canvas;
  return canvas;
}

// Local monochrome Game-icons silhouettes are rasterized at native game size,
// then colorized per prop. They are decorative only and never influence collision.
const ICON_FILES: Record<string, string> = {
  coin: "coins",
  potion: "health-potion",
  heart: "heart",
  chest: "locked-chest",
  chest_gold: "locked-chest",
  weapon: "ancient-sword",
  "battle-axe": "battle-axe",
  trident: "flaming-trident",
  thunder: "lightning-storm",
  relic: "laurel-crown",
  poison: "poison-bottle",
  temple: "greek-temple",
};
const iconImages = new Map<string, HTMLImageElement>();
const iconFrames = new Map<string, HTMLCanvasElement>();
for (const file of new Set(Object.values(ICON_FILES))) {
  const image = new Image();
  image.decoding = "async";
  image.src = __OLYMPUS_ART__[`icons/${file}.svg`];
  iconImages.set(file, image);
}

export const ItemAssets = {
  get ready(): boolean {
    return [...iconImages.values()].every((image) => image.complete && image.naturalWidth > 0);
  },

  frame(name: string, color: string, size = 32): HTMLCanvasElement | null {
    const file = ICON_FILES[name];
    const image = file ? iconImages.get(file) : undefined;
    if (!image?.complete || image.naturalWidth === 0) return null;
    const key = `${name}:${color}:${size}`;
    const cached = iconFrames.get(key);
    if (cached) return cached;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 2, 2, size - 4, size - 4);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = "source-over";
    iconFrames.set(key, canvas);
    return canvas;
  },
};

const MONSTER_ANIMS = ["idle", "move", "attack", "hurt", "death"] as const;
export type MonsterAnimation = (typeof MONSTER_ANIMS)[number];
const monsterSheets = new Map<MonsterAnimation, HTMLImageElement>();
const monsterFrames = new Map<string, HTMLCanvasElement>();
for (const animation of MONSTER_ANIMS) {
  const image = new Image();
  image.decoding = "async";
  image.src = __OLYMPUS_ART__[`monsters/snake/${animation}.png`];
  monsterSheets.set(animation, image);
}

export const MonsterAssets = {
  frame(animation: MonsterAnimation, frame: number): HTMLCanvasElement | null {
    const sheet = monsterSheets.get(animation);
    if (!sheet?.complete || sheet.naturalWidth < 16) return null;
    const frameCount = Math.max(1, Math.floor(sheet.naturalWidth / 16));
    const index = ((frame % frameCount) + frameCount) % frameCount;
    const key = `${animation}:${index}`;
    const cached = monsterFrames.get(key);
    if (cached) return cached;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, index * 16, 0, 16, 16, 0, 0, 16, 16);
    monsterFrames.set(key, canvas);
    return canvas;
  },
};

const TILE_PITCH = 17; // Kenney atlas: 16px cells separated by one pixel.
const tileSource = new Image();
tileSource.decoding = "async";
tileSource.src = __OLYMPUS_ART__["tiles/kenney-roguelike-dungeon.png"];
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
    // Staggered tile fragments add local material variation without changing
    // the room grid, floor bounds, hazard map, or collision geometry.
    if ((seed & 7) > 3) return;
    const rows: Record<string, number[]> = {
      crete: [7, 10],
      tartarus: [3, 7],
      sanctuary: [9, 10],
      olympus: [10, 14],
    };
    const choices = rows[theme] || rows.tartarus;
    const col = 8 + (Math.abs(seed) % 6);
    const row = choices[(seed >>> 4) & 1];
    const image = tileCell(col, row);
    if (!image) return;
    ctx.save();
    ctx.globalAlpha = theme === "tartarus" ? 0.22 : theme === "olympus" ? 0.18 : 0.15;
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
    const col = dir === "down" ? frame % 4 : dir === "up" ? 4 + (frame % 4) : row <= 11 ? 8 + (frame % 3) : 9;
    const canvas = document.createElement("canvas");
    canvas.width = CELL;
    canvas.height = CELL;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, col * PITCH, row * PITCH, CELL, CELL, 0, 0, CELL, CELL);
    if (name === "player") {
      // Keep the foot cycle, replace the helmet and mantle in native pixels.
      ctx.clearRect(0, 0, 32, 15);
      const ink: Record<string,string> = {x:"#180f18",r:"#6a1224",c:"#bb2631",a:"#f35b36",b:"#6b3824",g:"#c78536",h:"#ffe293",s:"#38202a"};
      const stamp = (x:number,y:number,lines:string[]) => lines.forEach((line,j)=>{
        [...line].forEach((v,i)=>{ if(ink[v]){ctx.fillStyle=ink[v];ctx.fillRect(x+i,y+j,1,1);} });
      });
      const sway = frame === 1 ? 1 : frame === 2 ? -1 : 0;
      const side = dir === "side";
      if (dir === "up" || side) {
        for(let j=0;j<13;j++){
          const dx = Math.round((side ? -5 : 0)*j/12 + sway*j/10);
          stamp((side?9:10)+dx,14+j,[side?"xrcacrrx":"xrcaccrccrrx"]);
        }
      }
      stamp(7,13,["..xrrccccccrrrrx..",".xracrghggbrccrrx.","xrcbrccggrrrrrrbrx"]);
      stamp(side?5:9,0,side?[
        "....xxrrrrrrxx","..xrccccaaaccrx",".xracccrrrrrccrx","xrccrrxx...xrrx","xrrx......xgggbx","rx......xgghhhhgbx","x......xggghhhgggbx",".......xbggggggggbx",".......xbgghhhhhhhx",".......xbgggxxxxxbx",".......xbbgggxxahgx","........xbgggxxxxgx","........xbggbxx..bx",".........xgbxx","..........bx"
      ]:[
        ".....xrrx","....xrccrx","....xcacrx","....xcacrx","....xgggbx","..xbghhhhgbx",".xbghhhggggbx",".xgghhgggggbx",".xghhhhhhhggx",
        ...(dir==="up"?[".xbggggggggbx",".xbbggggggbbx",".xsbbbbbbbbsx","..xssssssssx","...xxxxxxxx"]:[".xgxxxggxxxgx",".xghaaggaahgx",".xgbxxggxxbgx",".xggxxgbxxggx","..xgbxxxxbgx","...xbxxxxbx"])
      ]);
    }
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
