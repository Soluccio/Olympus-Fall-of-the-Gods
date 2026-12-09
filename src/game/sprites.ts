// ============================================================
// OLYMPUS — Sprites pixel-art procedurais cacheados
// Tudo desenhado pixel-a-pixel em offscreen e ampliado sem blur.
// ============================================================

import { CharacterAssets, ItemAssets, MonsterAssets } from "./assets";
import type { MonsterAnimation } from "./assets";

type Ctx = CanvasRenderingContext2D;

class Pix {
  c: HTMLCanvasElement;
  x: Ctx;
  constructor(public w: number, public h: number, public scale: number) {
    this.c = document.createElement("canvas");
    this.c.width = w * scale;
    this.c.height = h * scale;
    const ctx = this.c.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    ctx.scale(scale, scale);
    this.x = ctx;
  }
  r(x: number, y: number, w: number, h: number, color: string): void {
    this.x.fillStyle = color;
    this.x.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  // pixel com sombreamento automático simples
  finish(flash: boolean): HTMLCanvasElement {
    if (flash) {
      this.x.globalCompositeOperation = "source-atop";
      this.x.fillStyle = "#ffffff";
      this.x.fillRect(0, 0, this.w, this.h);
      this.x.globalCompositeOperation = "source-over";
    }
    return this.c;
  }
}

type Dir = "down" | "up" | "side";

interface HumanOpts {
  frame: number;
  dir: Dir;
  skin: string;
  skinD: string;
  armor: string;
  armorD: string;
  cloth: string;
  clothD: string;
  trim: string;
  hair: string;
  boots: string;
  eye: string;
  style: string; // variant key
  bulk?: number;
}

const CACHE = new Map<string, HTMLCanvasElement>();

function cache(key: string, build: () => HTMLCanvasElement): HTMLCanvasElement {
  let c = CACHE.get(key);
  if (!c) {
    c = build();
    CACHE.set(key, c);
  }
  return c;
}

// ---------- Humanoide parametrizado (base 20x28, scale 2) ----------
function drawHumanoid(p: Pix, o: HumanOpts): void {
  const f = o.frame;
  const d = o.dir;
  const bulk = o.bulk || 1;
  const cx = 10;
  const bodyW = Math.round(8 * bulk);
  const bx = cx - Math.round(bodyW / 2);

  // sombra interna das pernas / botas
  const legSwing = f === 0 ? 0 : 1;

  if (d === "down") {
    // ---- pernas ----
    p.r(bx + 1, 17 + legSwing, 3, 7 - legSwing, o.clothD);
    p.r(bx + bodyW - 4, 17 + (1 - legSwing), 3, 7 - (1 - legSwing), o.clothD);
    p.r(bx + 1, 23, 3, 2, o.boots);
    p.r(bx + bodyW - 4, 23, 3, 2, o.boots);
    // ---- torso / armadura ----
    p.r(bx, 9, bodyW, 8, o.armorD);
    p.r(bx + 1, 9, bodyW - 2, 7, o.armor);
    p.r(bx + 1, 9, 2, 6, "rgba(255,255,255,0.10)");
    p.r(bx + bodyW - 3, 10, 2, 6, "rgba(0,0,0,0.22)");
    // cinto
    p.r(bx, 15, bodyW, 2, o.trim);
    p.r(cx - 1, 15, 2, 2, "#fff3c4");
    // ---- braços ----
    p.r(bx - 2, 9, 2, 5, o.armorD);
    p.r(bx - 2, 9, 2, 2, o.armor);
    p.r(bx - 2, 14, 2, 2, o.skin);
    p.r(bx + bodyW, 9, 2, 5, o.armorD);
    p.r(bx + bodyW, 9, 2, 2, o.armor);
    p.r(bx + bodyW, 14, 2, 2, o.skin);
    // ---- pescoço / cabeça ----
    p.r(cx - 1, 8, 2, 2, o.skinD);
    p.r(cx - 3, 3, 6, 6, o.skin);
    p.r(cx - 3, 3, 6, 1, "rgba(255,255,255,0.14)");
    p.r(cx - 3, 8, 6, 1, o.skinD);
    // olhos
    p.r(cx - 2, 6, 1, 1, o.eye);
    p.r(cx + 1, 6, 1, 1, o.eye);
  } else if (d === "up") {
    // ---- pernas ----
    p.r(bx + 1, 17 + (1 - legSwing), 3, 7 - (1 - legSwing), o.clothD);
    p.r(bx + bodyW - 4, 17 + legSwing, 3, 7 - legSwing, o.clothD);
    p.r(bx + 1, 23, 3, 2, o.boots);
    p.r(bx + bodyW - 4, 23, 3, 2, o.boots);
    // ---- torso (costas + capa) ----
    p.r(bx, 9, bodyW, 8, o.armorD);
    p.r(bx + 1, 9, bodyW - 2, 7, o.armor);
    p.r(bx + 1, 10, bodyW - 2, 5, o.cloth);
    p.r(bx + 1, 10, 1, 5, "rgba(255,255,255,0.08)");
    p.r(bx, 15, bodyW, 2, o.trim);
    // braços
    p.r(bx - 2, 9, 2, 6, o.armorD);
    p.r(bx + bodyW, 9, 2, 6, o.armorD);
    // cabeça (costas)
    p.r(cx - 3, 3, 6, 6, o.skinD);
    p.r(cx - 3, 3, 6, 4, o.hair);
  } else {
    // side (virado para a direita; renderer faz flip para esquerda)
    const step = f === 0 ? 0 : 1;
    p.r(cx - 2, 17 + step, 3, 7 - step, o.clothD);
    p.r(cx + 1, 17 + (1 - step), 3, 7 - (1 - step), o.clothD);
    p.r(cx - 2, 23, 3, 2, o.boots);
    p.r(cx + 1, 23, 3, 2, o.boots);
    // torso
    p.r(bx + 1, 9, bodyW - 1, 8, o.armorD);
    p.r(bx + 1, 9, bodyW - 2, 7, o.armor);
    p.r(bx + 2, 9, 2, 6, "rgba(255,255,255,0.10)");
    p.r(bx + 1, 15, bodyW - 1, 2, o.trim);
    // braço da frente
    p.r(cx + 3, 9, 2, 5, o.armor);
    p.r(cx + 3, 14, 2, 2, o.skin);
    p.r(cx - 2, 9, 2, 5, o.armorD);
    // cabeça de perfil
    p.r(cx - 2, 3, 6, 6, o.skin);
    p.r(cx + 3, 4, 1, 4, o.skinD); // nariz/frente
    p.r(cx - 2, 3, 6, 2, o.hair);
    p.r(cx + 2, 6, 1, 1, o.eye);
    p.r(cx - 2, 8, 5, 1, o.skinD);
  }

  // ---- estilos de cabeça / extras ----
  drawHeadStyle(p, o, d, cx);
  drawBodyExtras(p, o, d, bx, bodyW);
}

function drawHeadStyle(p: Pix, o: HumanOpts, d: Dir, cx: number): void {
  const style = o.style;
  if (style === "player") {
    // cabelo negro com mecha + elmo? Sem elmo: cabelo curto e faixa de couro
    if (d === "down") {
      p.r(cx - 3, 2, 6, 2, "#241a16");
      p.r(cx - 3, 3, 1, 3, "#241a16");
      p.r(cx + 2, 3, 1, 2, "#241a16");
      p.r(cx - 3, 4, 6, 1, "#6b4a2b"); // faixa
      p.r(cx - 1, 2, 2, 1, "#d8b25a");
    } else if (d === "up") {
      p.r(cx - 3, 2, 6, 5, "#241a16");
      p.r(cx - 2, 2, 1, 1, "#3a2c22");
    } else {
      p.r(cx - 2, 2, 6, 2, "#241a16");
      p.r(cx - 2, 2, 1, 3, "#241a16");
      p.r(cx - 2, 4, 5, 1, "#6b4a2b");
    }
  } else if (style === "skeleton" || style === "skeleton_archer") {
    // crânio
    if (d === "down") {
      p.r(cx - 3, 3, 6, 6, "#e6dfc8");
      p.r(cx - 3, 3, 6, 1, "#f4eeda");
      p.r(cx - 2, 6, 2, 2, "#14100c"); // órbita
      p.r(cx + 1, 6, 2, 2, "#14100c");
      p.r(cx - 2, 6, 1, 1, "#ff5a3d");
      p.r(cx + 1, 6, 1, 1, "#ff5a3d");
      p.r(cx - 1, 8, 2, 1, "#b8b098");
      p.r(cx - 2, 9, 4, 1, "#c9c2aa"); // dentes
    } else if (d === "up") {
      p.r(cx - 3, 3, 6, 5, "#d8d0b6");
      p.r(cx - 2, 3, 4, 2, "#e6dfc8");
    } else {
      p.r(cx - 2, 3, 6, 6, "#e6dfc8");
      p.r(cx + 2, 6, 2, 2, "#14100c");
      p.r(cx + 3, 6, 1, 1, "#ff5a3d");
      p.r(cx + 3, 4, 1, 2, "#d8d0b6");
    }
    if (style === "skeleton_archer") {
      // capuz rasgado
      p.r(cx - 4, 2, 8, 2, "#3a4a3a");
      p.r(cx - 4, 2, 1, 6, "#2c3a2c");
      p.r(cx + 3, 2, 1, 5, "#2c3a2c");
      if (d === "up") p.r(cx - 3, 2, 6, 3, "#3a4a3a");
    }
  } else if (style === "imp") {
    // chifres + olhos de brasa
    if (d === "down") {
      p.r(cx - 4, 2, 2, 2, "#e8d8b0");
      p.r(cx + 2, 2, 2, 2, "#e8d8b0");
      p.r(cx - 4, 1, 1, 2, "#c9b88e");
      p.r(cx + 3, 1, 1, 2, "#c9b88e");
      p.r(cx - 2, 6, 2, 1, "#ffd23d");
      p.r(cx + 1, 6, 2, 1, "#ffd23d");
      p.r(cx - 1, 8, 1, 1, "#fff");
      p.r(cx + 1, 8, 1, 1, "#fff");
    } else if (d === "side") {
      p.r(cx + 2, 2, 2, 2, "#e8d8b0");
      p.r(cx + 3, 1, 1, 2, "#c9b88e");
      p.r(cx + 2, 6, 1, 1, "#ffd23d");
    } else {
      p.r(cx - 4, 2, 2, 2, "#e8d8b0");
      p.r(cx + 2, 2, 2, 2, "#e8d8b0");
    }
    // asas de morcego
    if (d !== "down") {
      p.r(cx - 7, 10, 3, 1, "#5a1c14");
      p.r(cx - 8, 11, 4, 2, "#6e2418");
      p.r(cx - 7, 13, 2, 1, "#4a160f");
      p.r(cx + 4, 10, 3, 1, "#5a1c14");
      p.r(cx + 4, 11, 4, 2, "#6e2418");
      p.r(cx + 5, 13, 2, 1, "#4a160f");
    } else {
      p.r(cx - 6, 10, 2, 3, "#6e2418");
      p.r(cx + 4, 10, 2, 3, "#6e2418");
    }
  } else if (style === "satyr") {
    // chifres + orelhas + barba
    if (d === "down") {
      p.r(cx - 4, 2, 1, 3, "#d8c8a0");
      p.r(cx + 3, 2, 1, 3, "#d8c8a0");
      p.r(cx - 5, 4, 2, 1, o.skinD); // orelha pontuda
      p.r(cx + 3, 4, 2, 1, o.skinD);
      p.r(cx - 2, 6, 1, 1, "#2a1a0c");
      p.r(cx + 1, 6, 1, 1, "#2a1a0c");
      p.r(cx - 2, 8, 4, 2, "#4a321c"); // barba
    } else if (d === "side") {
      p.r(cx + 2, 2, 1, 3, "#d8c8a0");
      p.r(cx + 3, 4, 2, 1, o.skinD);
      p.r(cx + 2, 6, 1, 1, "#2a1a0c");
      p.r(cx + 1, 8, 3, 2, "#4a321c");
    }
    // pernas de bode: cobrir com pelagem marrom
    p.r(cx - 3, 17, 3, 6, "#5a3d22");
    p.r(cx + 1, 17, 3, 6, "#5a3d22");
    p.r(cx - 3, 22, 3, 2, "#2c1d0e"); // cascos
    p.r(cx + 1, 22, 3, 2, "#2c1d0e");
  } else if (style === "bronze") {
    // elmo de bronze com crista vermelha
    if (d === "down") {
      p.r(cx - 4, 2, 8, 3, "#8a5e24");
      p.r(cx - 4, 2, 8, 1, "#e8c069");
      p.r(cx - 3, 5, 6, 1, "#6e4718");
      p.r(cx - 1, 0, 2, 3, "#a02828"); // crista
      p.r(cx - 1, 0, 1, 3, "#d04838");
      p.r(cx - 2, 6, 1, 1, "#1a1208");
      p.r(cx + 1, 6, 1, 1, "#1a1208");
    } else if (d === "up") {
      p.r(cx - 4, 2, 8, 5, "#8a5e24");
      p.r(cx - 4, 2, 8, 1, "#e8c069");
      p.r(cx - 1, 0, 2, 3, "#a02828");
    } else {
      p.r(cx - 2, 2, 6, 4, "#8a5e24");
      p.r(cx - 2, 2, 6, 1, "#e8c069");
      p.r(cx + 2, 0, 2, 3, "#a02828");
      p.r(cx + 2, 6, 1, 1, "#1a1208");
    }
  } else if (style === "hoplite") {
    // elmo branco-dourado com crista azul
    if (d === "down") {
      p.r(cx - 4, 2, 8, 4, "#dfe4f2");
      p.r(cx - 4, 2, 8, 1, "#ffffff");
      p.r(cx - 4, 5, 8, 1, "#d8b25a");
      p.r(cx - 2, 6, 1, 1, "#1a2440");
      p.r(cx + 1, 6, 1, 1, "#1a2440");
      p.r(cx - 1, 0, 2, 3, "#3a6ad8");
    } else if (d === "up") {
      p.r(cx - 4, 2, 8, 5, "#c9d2ec");
      p.r(cx - 1, 0, 2, 3, "#3a6ad8");
      p.r(cx - 3, 3, 6, 1, "#d8b25a");
    } else {
      p.r(cx - 2, 2, 6, 4, "#dfe4f2");
      p.r(cx + 2, 6, 1, 1, "#1a2440");
      p.r(cx + 2, 0, 2, 3, "#3a6ad8");
    }
  } else if (style === "priest") {
    // capuz + orbe no cajado (cajado desenhado no renderer)
    if (d === "down") {
      p.r(cx - 4, 1, 8, 4, "#33245c");
      p.r(cx - 3, 2, 6, 5, o.skin);
      p.r(cx - 2, 5, 2, 1, "#9ad8ff");
      p.r(cx + 1, 5, 2, 1, "#9ad8ff");
      p.r(cx - 4, 1, 8, 1, "#5a44a0");
    } else if (d === "up") {
      p.r(cx - 4, 1, 8, 7, "#2a1d4e");
      p.r(cx - 4, 1, 8, 1, "#5a44a0");
    } else {
      p.r(cx - 2, 1, 6, 5, "#33245c");
      p.r(cx - 1, 3, 4, 4, o.skin);
      p.r(cx + 2, 5, 1, 1, "#9ad8ff");
    }
  } else if (style === "gorgon") {
    // cabelo de serpentes
    if (d === "down") {
      p.r(cx - 4, 1, 2, 2, "#3f8f5a");
      p.r(cx - 5, 0, 1, 2, "#57c878");
      p.r(cx + 2, 1, 2, 2, "#3f8f5a");
      p.r(cx + 4, 0, 1, 2, "#57c878");
      p.r(cx - 1, 0, 2, 2, "#2f7048");
      p.r(cx - 2, 6, 1, 1, "#ffd23d");
      p.r(cx + 1, 6, 1, 1, "#ffd23d");
    } else if (d === "side") {
      p.r(cx + 2, 1, 3, 2, "#3f8f5a");
      p.r(cx + 4, 0, 1, 2, "#57c878");
      p.r(cx + 2, 6, 1, 1, "#ffd23d");
    } else {
      p.r(cx - 4, 1, 8, 3, "#2f7048");
      p.r(cx - 5, 0, 2, 2, "#3f8f5a");
      p.r(cx + 3, 0, 2, 2, "#3f8f5a");
    }
  } else if (style === "angel") {
    // auréola corrompida + asas negras
    if (d === "down") {
      p.r(cx - 2, 0, 4, 1, "#8a6ad8");
      p.r(cx - 3, 1, 6, 1, "#5a44a0");
      p.r(cx - 2, 6, 1, 1, "#c77dff");
      p.r(cx + 1, 6, 1, 1, "#c77dff");
    }
    // asas
    const wingC = "#241a33";
    const wingH = "#3a2a55";
    if (d === "up" || d === "side") {
      const dirS = d === "side" ? -1 : 1;
      for (let i = 0; i < 4; i++) {
        p.r(cx - 4 - i * 2, 8 + i * 2, 3, 2, i % 2 ? wingC : wingH);
        p.r(cx + 1 + i * 2, 8 + i * 2, 3, 2, i % 2 ? wingC : wingH);
      }
      void dirS;
    } else {
      p.r(cx - 7, 9, 3, 5, wingH);
      p.r(cx - 8, 12, 3, 5, wingC);
      p.r(cx + 4, 9, 3, 5, wingH);
      p.r(cx + 5, 12, 3, 5, wingC);
    }
  } else if (style === "guardian" || style === "sentinel") {
    // olhos brilhantes em fenda
    if (d === "down") {
      p.r(cx - 3, 5, 6, 1, "#0c0f14");
      p.r(cx - 2, 5, 2, 1, style === "guardian" ? "#7fe8ff" : "#7dffb0");
      p.r(cx + 1, 5, 2, 1, style === "guardian" ? "#7fe8ff" : "#7dffb0");
    } else if (d === "side") {
      p.r(cx + 1, 5, 3, 1, "#0c0f14");
      p.r(cx + 2, 5, 1, 1, style === "guardian" ? "#7fe8ff" : "#7dffb0");
      p.r(cx + 2, 8, 4, 4, o.armorD);
    }
  }
}

function drawBodyExtras(p: Pix, o: HumanOpts, d: Dir, bx: number, bodyW: number): void {
  const style = o.style;
  const cx = 10;
  if (style === "bronze") {
    // escudo no braço esquerdo (visível de frente/lado)
    if (d === "down") {
      p.r(bx - 5, 10, 4, 7, "#8a5e24");
      p.r(bx - 5, 10, 4, 1, "#e8c069");
      p.r(bx - 4, 11, 2, 5, "#b07a35");
      p.r(bx - 4, 13, 2, 1, "#e8c069");
    } else if (d === "side") {
      p.r(cx - 5, 10, 3, 6, "#8a5e24");
      p.r(cx - 5, 10, 3, 1, "#e8c069");
    }
    // lança
    if (d === "down" || d === "side") {
      p.r(cx + 5, 2, 1, 20, "#6b4a2b");
      p.r(cx + 4, 1, 3, 2, "#d8d2c0");
    }
  } else if (style === "hoplite") {
    // escudo redondo dourado
    if (d === "down") {
      p.r(bx - 5, 10, 5, 6, "#d8b25a");
      p.r(bx - 4, 11, 3, 4, "#8a6a2f");
      p.r(bx - 3, 12, 1, 2, "#f4d98b");
    }
    // lança com ponta azul
    p.r(cx + 5, 0, 1, 22, "#7a5a35");
    p.r(cx + 4, 0, 3, 2, "#9ad8ff");
    // capa azul
    if (d !== "down") {
      p.r(bx + 1, 9, bodyW - 2, 9, "#2c4a9e");
      p.r(bx + 1, 9, 1, 9, "#3a6ad8");
    } else {
      p.r(bx + 1, 16, bodyW - 2, 3, "#2c4a9e");
    }
  } else if (style === "priest") {
    // cajado com orbe
    p.r(cx + 5, 4, 1, 19, "#4a3220");
    p.r(cx + 4, 2, 3, 3, "#2a1d4e");
    p.r(cx + 4, 2, 3, 1, "#c9a8ff");
    p.r(cx + 5, 3, 1, 1, "#e8d8ff");
    // robe longo
    p.r(bx, 14, bodyW, 10, "#3a2a66");
    p.r(bx + 1, 14, 1, 10, "#5a44a0");
    p.r(bx, 23, bodyW, 2, o.trim);
  } else if (style === "gorgon") {
    // vestido + cauda de serpente
    p.r(bx, 15, bodyW, 6, "#2c7a52");
    p.r(bx + 1, 15, 2, 6, "#3f9e6e");
    p.r(cx - 2, 21, 5, 3, "#2c7a52");
    p.r(cx + 2, 23, 4, 2, "#24603f");
  } else if (style === "angel") {
    // armadura corrompida com rachaduras roxas
    p.r(bx + 2, 10, 1, 5, "#c77dff");
    p.r(bx + bodyW - 3, 11, 1, 4, "#7a3fd8");
    p.r(bx, 15, bodyW, 2, "#8a6ad8");
  } else if (style === "guardian") {
    // corpo rochoso extra
    p.r(bx - 1, 9, bodyW + 2, 9, o.armor);
    p.r(bx + 1, 11, 1, 4, o.armorD); // rachadura
    p.r(bx + bodyW - 2, 12, 1, 3, o.armorD);
    p.r(cx - 2, 14, 4, 1, o.trim); // musgo?
  } else if (style === "sentinel") {
    p.r(bx - 1, 9, bodyW + 2, 9, o.armor);
    p.r(bx + 2, 10, 1, 6, "#2c3a33");
    p.r(bx + bodyW - 3, 11, 1, 5, "#2c3a33");
    p.r(cx - 1, 13, 2, 1, "#7dffb0");
  } else if (style === "satyr") {
    // torso nu com colete
    p.r(bx + 1, 9, bodyW - 2, 6, o.skin);
    p.r(bx, 9, 2, 6, "#3f6b3a");
    p.r(bx + bodyW - 2, 9, 2, 6, "#3f6b3a");
    p.r(cx - 1, 11, 2, 1, o.skinD);
  } else if (style === "imp") {
    // torso vermelho + peito mais claro
    p.r(bx + 1, 10, bodyW - 2, 5, "#d85a3d");
  } else if (style === "skeleton" || style === "skeleton_archer") {
    // costelas
    if (d === "down") {
      p.r(bx + 2, 10, bodyW - 4, 1, "#e6dfc8");
      p.r(bx + 2, 12, bodyW - 4, 1, "#d8d0b6");
      p.r(bx + 2, 14, bodyW - 4, 1, "#c9c2aa");
    }
    p.r(bx, 15, bodyW, 2, "#5a3d22"); // tanga
  } else if (style === "player") {
    // peitoral de couro com brilho dourado
    p.r(cx - 1, 10, 2, 4, "#8a6a2f");
    p.r(cx - 1, 10, 1, 4, "#d8b25a");
    // cinto com fivela
    p.r(cx - 1, 15, 2, 2, "#f4d98b");
    // manto traseiro quando de costas
    if (d === "up") p.r(bx + 1, 12, bodyW - 2, 8, "#7c1f2b");
    if (d === "up") p.r(bx + 1, 12, 1, 8, "#a02838");
  }
}

// ---------- Pintores de atores ----------
const ACTOR_PAINTERS: Record<string, (p: Pix, dir: Dir, frame: number) => void> = {
  player: (p, dir, frame) =>
    drawHumanoid(p, {
      frame,
      dir,
      skin: "#e8b58c",
      skinD: "#b9825a",
      armor: "#4a3a5e",
      armorD: "#2e2440",
      cloth: "#7c1f2b",
      clothD: "#4d1019",
      trim: "#d8b25a",
      hair: "#241a16",
      boots: "#2c1d12",
      eye: "#3a2a1c",
      style: "player",
    }),
  skeleton: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#e6dfc8", skinD: "#b8b098", armor: "#6e6256", armorD: "#473e36",
      cloth: "#5a3d22", clothD: "#3a2814", trim: "#8a7a5a", hair: "#e6dfc8", boots: "#3a2c1c",
      eye: "#ff5a3d", style: "skeleton",
    }),
  skeleton_archer: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#d8d0b6", skinD: "#a89f86", armor: "#4a5a4a", armorD: "#2f3a2f",
      cloth: "#3a4a3a", clothD: "#243024", trim: "#7a8a6a", hair: "#3a4a3a", boots: "#2c3324",
      eye: "#ffd23d", style: "skeleton_archer",
    }),
  imp: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#b5402f", skinD: "#7e2418", armor: "#8e2f20", armorD: "#5e1c12",
      cloth: "#3a1410", clothD: "#240b08", trim: "#e8a04d", hair: "#1c0a08", boots: "#240b08",
      eye: "#ffd23d", style: "imp",
    }),
  bronze: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#d8a06a", skinD: "#a87444", armor: "#b07a35", armorD: "#6e4718",
      cloth: "#7c1f2b", clothD: "#4d1019", trim: "#e8c069", hair: "#3a2410", boots: "#3a2410",
      eye: "#1a1208", style: "bronze", bulk: 1.1,
    }),
  satyr: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#c98d5f", skinD: "#96623c", armor: "#3f6b3a", armorD: "#284724",
      cloth: "#5a3d22", clothD: "#3a2814", trim: "#8a6a2f", hair: "#3a2410", boots: "#2c1d0e",
      eye: "#2a1a0c", style: "satyr",
    }),
  guardian: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#7d8290", skinD: "#4a4e5c", armor: "#8b90a0", armorD: "#565c6e",
      cloth: "#4a4e5c", clothD: "#33373f", trim: "#5a7a4a", hair: "#4a4e5c", boots: "#33373f",
      eye: "#7fe8ff", style: "guardian", bulk: 1.45,
    }),
  gorgon: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#7fb88a", skinD: "#4f8a5e", armor: "#2c7a52", armorD: "#1c5236",
      cloth: "#5a2c7a", clothD: "#3a1c52", trim: "#d8b25a", hair: "#2f7048", boots: "#24603f",
      eye: "#ffd23d", style: "gorgon",
    }),
  sentinel: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#6f8a7a", skinD: "#46604f", armor: "#7d9a88", armorD: "#46604f",
      cloth: "#3a4a42", clothD: "#24302b", trim: "#7dffb0", hair: "#46604f", boots: "#2c3a33",
      eye: "#7dffb0", style: "sentinel", bulk: 1.35,
    }),
  hoplite: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#e8b58c", skinD: "#b9825a", armor: "#e8e6df", armorD: "#9aa0b8",
      cloth: "#2c4a9e", clothD: "#1c3070", trim: "#d8b25a", hair: "#d8b25a", boots: "#5a4326",
      eye: "#1a2440", style: "hoplite", bulk: 1.1,
    }),
  priest: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#c99a72", skinD: "#96684a", armor: "#4a3a7a", armorD: "#2a1d4e",
      cloth: "#3a2a66", clothD: "#241844", trim: "#c9a8ff", hair: "#2a1d4e", boots: "#1c1233",
      eye: "#9ad8ff", style: "priest",
    }),
  angel: (p, dir, frame) =>
    drawHumanoid(p, {
      frame, dir, skin: "#e8d8f0", skinD: "#b8a0c8", armor: "#e6e2f2", armorD: "#8a7fb0",
      cloth: "#3a2a55", clothD: "#241a33", trim: "#8a6ad8", hair: "#d8c8f0", boots: "#241a33",
      eye: "#c77dff", style: "angel",
    }),
  snake: (p, dir, frame) => drawSnake(p, frame, dir),
};

function drawSnake(p: Pix, frame: number, dir: Dir): void {
  // serpente de 20x14
  const wig = frame === 0 ? 0 : 1;
  const body = "#3f8f5a";
  const bodyD = "#2c6640";
  const belly = "#b8e8c4";
  // corpo em S
  const segs: [number, number, number, number][] = [
    [2, 9 + wig, 12, 4],
    [6, 7 - wig, 10, 4],
    [10, 5 + wig, 8, 4],
  ];
  for (const [x, y, w, h] of segs) {
    p.r(x, y, w, h, bodyD);
    p.r(x, y, w, h - 1, body);
    p.r(x + 1, y + h - 2, w - 2, 1, belly);
  }
  // cabeça
  const hx = dir === "side" ? 16 : 15;
  p.r(hx, 3 + wig, 5, 4, body);
  p.r(hx + 3, 4 + wig, 1, 1, "#ffd23d");
  p.r(hx + 4, 6 + wig, 2, 1, "#a02838"); // língua
  p.r(hx - 1, 3 + wig, 2, 1, "#57c878");
}

// ---------- Chefes ----------
function buildCerberus(frame: number, flash: boolean): HTMLCanvasElement {
  const p = new Pix(56, 40, 3);
  const fur = "#241716";
  const fur2 = "#3a2420";
  const ember = "#ff7a2f";
  const bone = "#d8c8a0";
  const f = frame;
  // cauda
  p.r(2, 20 + f, 6, 3, fur);
  p.r(1, 18 + f, 3, 3, fur2);
  // corpo
  p.r(8, 16, 34, 14, fur);
  p.r(10, 14, 30, 14, fur2);
  p.r(12, 24, 26, 5, "#1a0f0e");
  // rachaduras de brasa
  p.r(16, 17, 1, 6, ember);
  p.r(24, 16, 1, 8, ember);
  p.r(32, 18, 1, 5, ember);
  p.r(20, 20, 4, 1, "#ffd23d");
  // pernas
  const lp = f === 0 ? 0 : 2;
  p.r(10, 28, 6, 8 - lp, fur);
  p.r(11, 35 - lp, 6, 3, "#140b0a");
  p.r(20, 28, 6, 8 - (2 - lp), fur);
  p.r(20, 35 - (2 - lp), 6, 3, "#140b0a");
  p.r(32, 28, 6, 8 - lp, fur);
  p.r(33, 35 - lp, 6, 3, "#140b0a");
  // correntes
  p.r(14, 26, 20, 2, "#6e6a78");
  p.r(18, 26, 2, 2, "#9a96a8");
  p.r(26, 26, 2, 2, "#9a96a8");
  // três cabeças
  const head = (hx: number, hy: number, tilt: number) => {
    p.r(hx, hy + 2, 12, 10, fur);
    p.r(hx + 1, hy, 10, 8, fur2);
    p.r(hx + 2, hy + 6, 8, 3, "#1a0f0e"); // focinho
    p.r(hx + 8, hy + 8, 3, 2, bone); // dentes
    p.r(hx + 2, hy + 8, 2, 2, bone);
    // olhos
    p.r(hx + 2, hy + 3 + tilt, 2, 2, "#ffd23d");
    p.r(hx + 7, hy + 3 + tilt, 2, 2, "#ff5a2d");
    // orelhas
    p.r(hx + 1, hy - 2, 2, 3, fur);
    p.r(hx + 9, hy - 2, 2, 3, fur);
    p.r(hx + 1, hy - 3, 1, 1, ember);
  };
  head(34, 4, 0); // direita
  head(26, 0, 1); // centro
  head(16, 5, 0); // esquerda
  // chamas na juba
  p.r(28, -1 + (f ? 1 : 0), 2, 2, ember);
  p.r(31, -2 + (f ? 0 : 1), 2, 2, "#ffd23d");
  p.r(20, 4, 2, 2, ember);
  return p.finish(flash);
}

function buildMinotaur(frame: number, flash: boolean): HTMLCanvasElement {
  const p = new Pix(40, 46, 3);
  const skin = "#8a5a34";
  const skinD = "#5e3a1e";
  const bronze = "#b07a35";
  const bronzeL = "#e8c069";
  const f = frame;
  // pernas
  p.r(12, 30, 7, 12 - f, skinD);
  p.r(13, 40 - f, 8, 4, "#2c1d12");
  p.r(22, 30, 7, 12 - (1 - f), skinD);
  p.r(21, 40 - (1 - f), 8, 4, "#2c1d12");
  // torso musculoso
  p.r(10, 16, 20, 16, skinD);
  p.r(11, 16, 18, 14, skin);
  p.r(13, 18, 5, 5, "#a87444"); // peitoral
  p.r(22, 18, 5, 5, "#a87444");
  p.r(18, 22, 4, 1, skinD); // abd
  p.r(18, 25, 4, 1, skinD);
  // cinto de bronze + saia de tiras
  p.r(10, 29, 20, 3, bronze);
  p.r(10, 29, 20, 1, bronzeL);
  p.r(14, 32, 3, 5, "#6e4718");
  p.r(19, 32, 3, 6, "#6e4718");
  p.r(24, 32, 3, 5, "#6e4718");
  // braços
  p.r(5, 17, 6, 12, skin);
  p.r(5, 17, 6, 3, "#a87444");
  p.r(4, 27, 7, 5, skinD); // mão
  p.r(29, 17, 6, 12, skin);
  p.r(29, 17, 6, 3, "#a87444");
  p.r(29, 27, 7, 5, skinD);
  // ombreiras
  p.r(4, 15, 8, 4, bronze);
  p.r(4, 15, 8, 1, bronzeL);
  p.r(28, 15, 8, 4, bronze);
  p.r(28, 15, 8, 1, bronzeL);
  // cabeça de touro
  p.r(13, 4, 14, 12, skinD);
  p.r(14, 5, 12, 9, skin);
  p.r(15, 11, 10, 4, "#6e4718"); // focinho
  p.r(17, 12, 2, 1, "#1c0f08"); // narina
  p.r(22, 12, 2, 1, "#1c0f08");
  // olhos
  p.r(16, 8, 2, 2, "#ffd23d");
  p.r(23, 8, 2, 2, "#ffd23d");
  p.r(16, 8, 1, 1, "#ff5a2d");
  p.r(23, 8, 1, 1, "#ff5a2d");
  // chifres enormes
  p.r(10, 4, 5, 2, bone2());
  p.r(7, 1, 4, 3, "#e8d8b0");
  p.r(6, 0, 2, 2, "#f4eeda");
  p.r(25, 4, 5, 2, "#d8c8a0");
  p.r(29, 1, 4, 3, "#e8d8b0");
  p.r(32, 0, 2, 2, "#f4eeda");
  // argola no nariz
  p.r(19, 14, 2, 1, bronzeL);
  // machado gigante (mão direita)
  p.r(34, 8, 2, 30, "#5a3d22");
  p.r(31, 6, 9, 7, "#9aa0b8");
  p.r(31, 6, 9, 2, "#e6e2f2");
  p.r(32, 12, 7, 2, "#565c6e");
  p.r(35, 4, 3, 3, bronzeL);
  return p.finish(flash);
}
function bone2(): string {
  return "#d8c8a0";
}

function buildMedusa(frame: number, flash: boolean): HTMLCanvasElement {
  const p = new Pix(40, 46, 3);
  const skin = "#8fc89a";
  const skinD = "#4f8a5e";
  const robe = "#3f2c66";
  const robeD = "#2a1d4e";
  const gold = "#d8b25a";
  const f = frame;
  // cauda serpentina
  p.r(12, 34, 16, 6, "#2c7a52");
  p.r(8, 38 + f, 18, 5, "#2c7a52");
  p.r(6, 40 + f, 10, 4, "#24603f");
  p.r(14, 35, 12, 2, "#57c878");
  // torso/veste
  p.r(12, 18, 16, 18, robeD);
  p.r(13, 18, 14, 16, robe);
  p.r(14, 20, 3, 12, "#5a3f8f");
  p.r(12, 26, 16, 2, gold); // cinto
  p.r(18, 26, 4, 2, "#f4d98b");
  // braços
  p.r(8, 19, 4, 11, skin);
  p.r(7, 28, 5, 4, skinD);
  p.r(28, 19, 4, 11, skin);
  p.r(28, 28, 5, 4, skinD);
  // ombreiras de ouro
  p.r(8, 17, 5, 3, gold);
  p.r(27, 17, 5, 3, gold);
  // pescoço + rosto
  p.r(18, 14, 4, 4, skinD);
  p.r(14, 6, 12, 10, skin);
  p.r(14, 6, 12, 2, "#b8e8c4");
  p.r(15, 14, 10, 2, skinD);
  // olhos dourados brilhantes
  p.r(16, 10, 3, 2, "#ffd23d");
  p.r(21, 10, 3, 2, "#ffd23d");
  p.r(17, 10, 1, 2, "#fff3c4");
  p.r(22, 10, 1, 2, "#fff3c4");
  // lábios
  p.r(18, 13, 4, 1, "#a04060");
  // cobras no cabelo
  const snake = (sx: number, sy: number, flip: number) => {
    p.r(sx, sy, 2, 6, "#2f7048");
    p.r(sx + flip * 2, sy - 2 + f, 2, 4, "#3f8f5a");
    p.r(sx + flip * 3, sy - 3 + f, 2, 2, "#57c878");
    p.r(sx + flip * 4, sy - 3 + f, 1, 1, "#ffd23d");
  };
  snake(13, 2, -1);
  snake(17, 0, 0);
  snake(21, 1, 1);
  snake(25, 3, 1);
  p.r(14, 4, 12, 4, "#24603f");
  return p.finish(flash);
}

function buildZeus(frame: number, flash: boolean): HTMLCanvasElement {
  const p = new Pix(48, 52, 3);
  const skin = "#f0d0b0";
  const armor = "#e8e2d0";
  const armorD = "#9aa0b8";
  const gold = "#f4d98b";
  const goldD = "#b8862f";
  const cape = "#3a2a66";
  const capeD = "#241a44";
  const f = frame;
  // capa atrás
  p.r(10, 16, 28, 30, capeD);
  p.r(12, 18, 24, 28, cape);
  p.r(12, 18, 3, 26, "#5a44a0");
  // pernas (grevas)
  p.r(17, 36, 6, 12 - f, armorD);
  p.r(17, 36, 6, 3, gold);
  p.r(16, 46 - f, 8, 4, goldD);
  p.r(26, 36, 6, 12 - (1 - f), armorD);
  p.r(26, 36, 6, 3, gold);
  p.r(25, 46 - (1 - f), 8, 4, goldD);
  // torso armadura muscular
  p.r(14, 16, 20, 20, armorD);
  p.r(15, 16, 18, 18, armor);
  p.r(17, 18, 6, 6, "#ffffff");
  p.r(25, 18, 6, 6, "#d8d2c0");
  // rachaduras corrompidas roxas
  p.r(20, 20, 1, 8, "#a855f7");
  p.r(27, 24, 1, 7, "#7a3fd8");
  p.r(18, 28, 3, 1, "#c77dff");
  // cinturão
  p.r(14, 33, 20, 3, goldD);
  p.r(21, 33, 6, 3, gold);
  p.r(23, 33, 2, 3, "#fff3c4");
  // braços
  p.r(8, 17, 6, 13, armor);
  p.r(8, 17, 6, 3, gold);
  p.r(7, 28, 7, 6, skin);
  p.r(34, 17, 6, 13, armor);
  p.r(34, 17, 6, 3, gold);
  p.r(34, 28, 7, 6, skin);
  // ombreiras monumentais
  p.r(6, 14, 10, 5, goldD);
  p.r(6, 14, 10, 2, gold);
  p.r(32, 14, 10, 5, goldD);
  p.r(32, 14, 10, 2, gold);
  // barba
  p.r(19, 11, 10, 8, "#e8e2f2");
  p.r(20, 15, 8, 6, "#d0c8e0");
  p.r(22, 19, 4, 2, "#b8aed0");
  // rosto
  p.r(18, 5, 12, 9, skin);
  p.r(18, 5, 12, 2, "#ffe8cc");
  // olhos brilhantes
  p.r(20, 9, 2, 2, "#9ad8ff");
  p.r(26, 9, 2, 2, "#9ad8ff");
  p.r(20, 9, 1, 1, "#ffffff");
  p.r(26, 9, 1, 1, "#ffffff");
  // coroa de raios / louros dourados
  p.r(17, 3, 14, 2, gold);
  p.r(18, 2, 2, 2, "#fff3c4");
  p.r(23, 1, 2, 3, "#9ad8ff");
  p.r(28, 2, 2, 2, "#fff3c4");
  p.r(23, 0, 1, 2, "#ffffff");
  // raio na mão
  p.r(38, 4, 2, 10, "#9ad8ff");
  p.r(37, 6, 4, 2, "#ffffff");
  p.r(38, 12, 2, 4, "#7fb2ff");
  p.r(36, 14, 3, 2, "#ffe9a8");
  return p.finish(flash);
}

// ---------- Props ----------
const PROP_PAINTERS: Record<string, (p: Pix, frame: number) => void> = {
  coin: (p, frame) => {
    const w = [8, 6, 3, 6][frame % 4];
    const x = 4 - ((w / 2) | 0);
    p.r(x, 2, w, 8, "#8a6a2f");
    p.r(x, 1, w, 8, "#d8b25a");
    p.r(x + 1, 2, Math.max(1, w - 2), 6, "#f4d98b");
    p.r(3, 3, 2, 4, "#fff3c4");
  },
  potion: (p) => {
    p.r(4, 0, 4, 2, "#8a6a2f"); // rolha
    p.r(3, 2, 6, 2, "#c9b88e"); // gargalo
    p.r(2, 4, 8, 8, "#5a1020");
    p.r(2, 4, 8, 2, "#a02838");
    p.r(3, 5, 6, 6, "#e0384c");
    p.r(4, 6, 2, 3, "#ff8a9a");
    p.r(3, 12, 6, 1, "#2c0810");
  },
  heart: (p) => {
    p.r(2, 3, 3, 3, "#e0384c");
    p.r(7, 3, 3, 3, "#e0384c");
    p.r(2, 5, 8, 3, "#e0384c");
    p.r(3, 8, 6, 2, "#c02038");
    p.r(4, 10, 4, 1, "#a0182c");
    p.r(3, 4, 1, 1, "#ff9aa8");
  },
  chest: (p, frame) => {
    // 18x14
    p.r(1, 6, 16, 7, "#5a3d22");
    p.r(1, 6, 16, 2, "#7a5530");
    p.r(2, 7, 14, 5, "#6b4a2b");
    p.r(1, 9, 16, 1, "#3a2814");
    p.r(8, 6, 2, 7, "#d8b25a");
    p.r(7, 8, 4, 3, "#f4d98b");
    if (frame === 1) {
      // aberto: tampa levantada + brilho
      p.r(1, 1, 16, 4, "#5a3d22");
      p.r(1, 1, 16, 1, "#8a6a2f");
      p.r(3, 5, 12, 2, "#ffd23d");
      p.r(5, 4, 8, 1, "#fff3c4");
    } else {
      p.r(1, 4, 16, 3, "#6b4a2b");
      p.r(1, 4, 16, 1, "#8a6a2f");
    }
  },
  weapon: (p) => {
    p.r(5, 7, 8, 2, "#d9dfeb"); p.r(4, 5, 2, 6, "#d8b25a"); p.r(2, 7, 2, 2, "#3a2c1c");
  },
  "battle-axe": (p) => {
    p.r(7, 3, 2, 10, "#6b4a2b"); p.r(8, 3, 5, 4, "#d9dfeb");
  },
  trident: (p) => {
    p.r(7, 4, 2, 10, "#9b6a3a"); p.r(4, 4, 8, 2, "#ff9b54"); p.r(5, 2, 2, 3, "#ff9b54"); p.r(9, 2, 2, 3, "#ff9b54");
  },
  thunder: (p) => {
    p.r(7, 2, 4, 5, "#9ad8ff"); p.r(5, 7, 4, 2, "#9ad8ff"); p.r(6, 9, 3, 5, "#9ad8ff");
  },
  relic: (p) => {
    p.r(3, 6, 10, 2, "#e9cb79"); p.r(4, 4, 2, 2, "#e9cb79"); p.r(10, 4, 2, 2, "#e9cb79");
  },
  poison: (p) => {
    p.r(6, 2, 4, 3, "#67c889"); p.r(4, 5, 8, 8, "#67c889"); p.r(6, 8, 3, 3, "#b8e8c4");
  },
  temple: (p) => {
    p.r(3, 3, 10, 2, "#e8d8b0"); p.r(2, 12, 12, 2, "#e8d8b0");
    for (let x = 4; x < 12; x += 3) p.r(x, 5, 2, 7, "#e8d8b0");
  },
  chest_gold: (p, frame) => {
    p.r(1, 6, 16, 7, "#6e4718");
    p.r(1, 6, 16, 2, "#b8862f");
    p.r(2, 7, 14, 5, "#d8b25a");
    p.r(1, 9, 16, 1, "#8a6a2f");
    p.r(8, 6, 2, 7, "#fff3c4");
    p.r(7, 8, 4, 3, "#fff3c4");
    if (frame === 1) {
      p.r(1, 1, 16, 4, "#b8862f");
      p.r(3, 5, 12, 2, "#ffe9a8");
    } else {
      p.r(1, 4, 16, 3, "#d8b25a");
    }
  },
};

export const Sprites = {
  actor(name: string, dir: Dir, frame: number, flash: boolean, animation: MonsterAnimation = "move"): HTMLCanvasElement {
    if (name === "snake") {
      const imported = MonsterAssets.frame(flash ? "hurt" : animation, frame);
      if (imported) return imported;
    }
    const key = `a:${name}:${dir}:${frame}:${flash ? 1 : 0}`;
    if (CharacterAssets.supports(name)) {
      // Do not cache a procedural fallback while the local atlas is loading.
      const imported = CharacterAssets.frame(name, dir, frame, flash);
      if (imported) return imported;
      const painter = ACTOR_PAINTERS[name] || ACTOR_PAINTERS.player;
      const p = new Pix(20, 28, 2);
      painter(p, dir, frame);
      return p.finish(flash);
    }
    return cache(key, () => {
      const painter = ACTOR_PAINTERS[name] || ACTOR_PAINTERS.player;
      const p = new Pix(20, 28, 2);
      painter(p, dir, frame);
      return p.finish(flash);
    });
  },
  boss(id: string, frame: number, flash: boolean): HTMLCanvasElement {
    const key = `b:${id}:${frame}:${flash ? 1 : 0}`;
    return cache(key, () => {
      if (id === "cerberus") return buildCerberus(frame, flash);
      if (id === "minotaur") return buildMinotaur(frame, flash);
      if (id === "medusa") return buildMedusa(frame, flash);
      return buildZeus(frame, flash);
    });
  },
  prop(name: string, frame: number): HTMLCanvasElement {
    const importedColor: Record<string, string> = {
      coin: "#f5d477",
      potion: "#e9475b",
      heart: "#ef485d",
      chest: "#c99543",
      chest_gold: "#ffe08a",
      relic: "#e9cb79",
      weapon: "#d9dfeb",
      "battle-axe": "#d9dfeb",
      poison: "#67c889",
      thunder: "#9ad8ff",
      trident: "#ff9b54",
    };
    if (name !== "chest" || frame === 0) {
      const imported = ItemAssets.frame(name, importedColor[name] || "#e8d8b0", 48);
      if (imported) return imported;
    }
    const key = `p:${name}:${frame}`;
    return cache(key, () => {
      const dims: Record<string, [number, number, number]> = {
        coin: [8, 10, 3],
        potion: [12, 14, 3],
        heart: [12, 12, 3],
        chest: [18, 14, 3],
        chest_gold: [18, 14, 3],
      };
      const [w, h, s] = dims[name] || [16, 16, 3];
      const p = new Pix(w, h, s);
      (PROP_PAINTERS[name] || PROP_PAINTERS.coin)(p, frame);
      return p.finish(false);
    });
  },
};

export type { Dir };
