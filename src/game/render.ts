// ============================================================
// OLYMPUS — Renderer Canvas 2D: mundo, sprites pixel-art,
// profundidade por Y, iluminação, partículas, debug e menu.
// ============================================================
import { ENEMIES, THEMES, WEAPONS } from "./data";
import { EnvironmentAssets, ItemAssets } from "./assets";
import type { MonsterAnimation } from "./assets";
import { Sprites } from "./sprites";
import { TILE } from "./world";
import type { Game } from "./engine";
import type { DecorItem, Enemy, Solid } from "./types";

export class Renderer {
  g: Game;
  private staticLayer: HTMLCanvasElement | null = null;
  private builtFor: unknown = null;
  private staticHasAssets = false;
  private staticHasIcons = false;
  private menuStars: { x: number; y: number; r: number; tw: number }[] = [];

  constructor(g: Game) {
    this.g = g;
    for (let i = 0; i < 90; i++) this.menuStars.push({ x: Math.random(), y: Math.random() * 0.6, r: Math.random() * 1.6 + 0.4, tw: Math.random() * 6 });
  }

  render(): void {
    const g = this.g;
    const ctx = g.ctx;
    ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (g.scene === "menu" || !g.level) {
      this.drawMenuBg(ctx, g.menuT);
      return;
    }
    this.drawGame(ctx);
  }

  // ============================================================
  // FUNDO DO MENU PRINCIPAL
  // ============================================================
  private drawMenuBg(ctx: CanvasRenderingContext2D, t: number): void {
    const w = this.g.cssW;
    const h = this.g.cssH;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#070512");
    grad.addColorStop(0.45, "#160d24");
    grad.addColorStop(0.75, "#2a1220");
    grad.addColorStop(1, "#0c0710");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // estrelas
    for (const s of this.menuStars) {
      const a = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 + s.tw));
      ctx.fillStyle = `rgba(230,225,255,${a * 0.8})`;
      ctx.fillRect(s.x * w, s.y * h, s.r, s.r);
    }

    // relâmpagos ocasionais
    const boltSeed = Math.floor(t / 3.2);
    const boltT = t % 3.2;
    if ((boltSeed * 73856093) % 7 < 2 && boltT < 0.18) {
      const bx = w * (0.2 + (((boltSeed * 12345) % 60) / 100));
      ctx.strokeStyle = `rgba(200,225,255,${0.8 * (1 - boltT / 0.18)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let x = bx;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < h * 0.55) {
        x += (Math.random() - 0.5) * 46;
        y += 24 + Math.random() * 30;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(180,200,255,${0.10 * (1 - boltT / 0.18)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // silhueta do Olimpo ao fundo
    const cx = w / 2;
    const baseY = h * 0.82;
    ctx.fillStyle = "#0d0817";
    // montanhas
    ctx.beginPath();
    ctx.moveTo(0, baseY + 60);
    ctx.lineTo(w * 0.18, h * 0.55);
    ctx.lineTo(w * 0.32, baseY);
    ctx.lineTo(w * 0.42, h * 0.5);
    ctx.lineTo(cx, h * 0.42);
    ctx.lineTo(w * 0.58, h * 0.5);
    ctx.lineTo(w * 0.68, baseY);
    ctx.lineTo(w * 0.82, h * 0.56);
    ctx.lineTo(w, baseY + 60);
    ctx.closePath();
    ctx.fill();

    // templo com colunas
    const tw = Math.min(460, w * 0.6);
    const th = tw * 0.42;
    const tx = cx - tw / 2;
    const ty = baseY - th;
    ctx.fillStyle = "#171029";
    // base
    ctx.fillRect(tx - 20, ty + th - 18, tw + 40, 22);
    ctx.fillRect(tx - 10, ty + th - 30, tw + 20, 14);
    // colunas
    const cols = 7;
    const cw = tw / (cols * 1.7);
    for (let i = 0; i < cols; i++) {
      const x = tx + (tw / (cols - 1)) * i - cw / 2;
      ctx.fillStyle = i % 2 ? "#1d1533" : "#221938";
      ctx.fillRect(x, ty + 18, cw, th - 40);
      ctx.fillStyle = "#2c2148";
      ctx.fillRect(x - 3, ty + 14, cw + 6, 8);
      ctx.fillRect(x - 3, ty + th - 26, cw + 6, 8);
    }
    // frontão
    ctx.fillStyle = "#241a3e";
    ctx.beginPath();
    ctx.moveTo(tx - 26, ty + 16);
    ctx.lineTo(cx, ty - 26);
    ctx.lineTo(tx + tw + 26, ty + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3a2c63";
    ctx.fillRect(tx - 30, ty + 14, tw + 60, 8);
    // brilho dourado no frontão
    ctx.fillStyle = `rgba(244,217,139,${0.25 + 0.2 * Math.sin(t * 2)})`;
    ctx.beginPath();
    ctx.arc(cx, ty + 2, 7, 0, Math.PI * 2);
    ctx.fill();

    // braseiros do primeiro plano
    for (const fx of [w * 0.16, w * 0.84]) {
      const fy = h * 0.86;
      ctx.fillStyle = "#241826";
      ctx.fillRect(fx - 7, fy - 6, 14, 26);
      ctx.fillStyle = "#3a2418";
      ctx.fillRect(fx - 12, fy - 12, 24, 8);
      const fl = 1 + Math.sin(t * 9 + fx) * 0.18;
      const fg = ctx.createRadialGradient(fx, fy - 16, 2, fx, fy - 16, 60 * fl);
      fg.addColorStop(0, "rgba(255,210,120,0.85)");
      fg.addColorStop(0.4, "rgba(255,120,40,0.4)");
      fg.addColorStop(1, "rgba(255,80,20,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy - 16, 60 * fl, 0, Math.PI * 2);
      ctx.fill();
    }

    // névoa inferior
    const mist = ctx.createLinearGradient(0, h * 0.7, 0, h);
    mist.addColorStop(0, "rgba(60,40,80,0)");
    mist.addColorStop(1, "rgba(20,12,30,0.85)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);

    // partículas de brasa
    for (let i = 0; i < 40; i++) {
      const seed = i * 97.13;
      const speed = 18 + (i % 7) * 6;
      const px = ((Math.sin(seed) * 0.5 + 0.5) * w + Math.sin(t * 0.5 + i) * 30);
      const py = h - ((t * speed + seed * 13) % (h * 0.9));
      const a = 0.25 + 0.5 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = i % 3 === 0 ? `rgba(255,180,80,${a})` : `rgba(255,110,50,${a * 0.8})`;
      const sz = 1.5 + (i % 3);
      ctx.fillRect(px, py, sz, sz);
    }

    // vinheta
    const vg = ctx.createRadialGradient(cx, h * 0.45, h * 0.3, cx, h * 0.5, h * 0.95);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.65)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  // ============================================================
  // JOGO
  // ============================================================
  // World-space light stays behind combat cues and actors.
  private sanctuaryLight(c: CanvasRenderingContext2D, t: number): void {
    c.save();
    c.scale(TILE, TILE);
    c.beginPath();
    c.rect(2, 2, 24, 16);
    c.clip();
    const shade = c.createRadialGradient(14, 9, 3, 14, 9, 14);
    shade.addColorStop(0, "rgba(12,16,42,0)");
    shade.addColorStop(1, "rgba(5,10,32,.65)");
    c.fillStyle = shade;
    c.fillRect(2, 2, 24, 16);
    c.globalCompositeOperation = "lighter";
    // Bronze solar inlay between the shrine and the starting position.
    c.save();
    c.translate(14, 10);
    c.scale(1, .72);
    c.strokeStyle = "rgba(247,175,89,.34)";
    c.lineWidth = .045;
    for (const radius of [1.35, 2.82, 3]) {
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.stroke();
    }
    for (let i = 0; i < 16; i++) {
      c.rotate(Math.PI / 8);
      c.beginPath();
      c.moveTo(-.16, 1.44);
      c.lineTo(0, i % 2 ? 2.14 : 2.69);
      c.lineTo(.16, 1.44);
      c.stroke();
    }
    c.restore();
    for (const x of [8, 12.2, 13.4, 19]) {
      const width = x === 12.2 ? 2.4 : .74;
      const ray = c.createLinearGradient(x, 2, x - 3, 14);
      ray.addColorStop(0, "rgba(134,176,255,.19)");
      ray.addColorStop(1, "rgba(90,144,255,0)");
      c.fillStyle = ray;
      c.beginPath();
      c.moveTo(x, 2);
      c.lineTo(x + width, 2);
      c.lineTo(x + width * 1.6 - 3, 14);
      c.lineTo(x - 4, 14);
      c.fill();
    }
    for (const x of [12.5, 15.5]) {
      const glow = c.createRadialGradient(x, 8.5, 0, x, 8.5, 3.2);
      glow.addColorStop(0, "rgba(255,116,34,.38)");
      glow.addColorStop(1, "rgba(255,75,12,0)");
      c.fillStyle = glow;
      c.fillRect(x - 3.2, 5.3, 6.4, 6.4);
      c.fillStyle = "#ffbf65";
      for (let i = 0; i < 14; i++) {
        const life = (i * .618 + t * (.21 + i % 3 * .04) + x) % 1;
        c.globalAlpha = .8 * Math.sin(life * Math.PI);
        c.fillRect(x + .34 * Math.sin(i * 7 + life * 5) - life * .48,
          7.9 - life * 3.6, .055, .085);
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }

  private drawGame(ctx: CanvasRenderingContext2D): void {
    const g = this.g;
    const lvl = g.level!;
    const theme = THEMES[lvl.theme] || THEMES.tartarus;
    const z = g.cam.zoom;
    const shx = (Math.random() - 0.5) * g.cam.shake;
    const shy = (Math.random() - 0.5) * g.cam.shake;

    ctx.fillStyle = theme.sky;
    ctx.fillRect(0, 0, g.cssW, g.cssH);

    ctx.save();
    ctx.translate(Math.round(-g.cam.x * z + shx), Math.round(-g.cam.y * z + shy));
    ctx.scale(z, z);

    // camada estática (chão, paredes, decor)
    if (this.builtFor !== lvl || (!this.staticHasAssets && EnvironmentAssets.ready) || (!this.staticHasIcons && ItemAssets.ready)) {
      this.staticLayer = this.buildStaticLayer();
      this.builtFor = lvl;
      this.staticHasAssets = EnvironmentAssets.ready;
      this.staticHasIcons = ItemAssets.ready;
    }
    if (this.staticLayer) ctx.drawImage(this.staticLayer, 0, 0);

    if (lvl.rooms[0]?.id === "SANC") this.sanctuaryLight(ctx, g.time);
    this.drawHazardsDynamic(ctx);
    this.drawTraps(ctx);
    this.drawFields(ctx);
    this.drawTelegraphs(ctx);
    this.drawDoors(ctx);
    this.drawPortals(ctx);

    // lista de profundidade (pés = y base)
    type Draw = { y: number; fn: () => void };
    const list: Draw[] = [];
    for (const s of lvl.solids) {
      if ((s as unknown as { broken?: boolean }).broken) continue;
      list.push({ y: s.y + s.h, fn: () => this.drawSolid(ctx, s) });
    }
    for (const c of lvl.chests) {
      list.push({ y: c.y + 26, fn: () => this.drawChest(ctx, c.x + 9, c.y + 26, c.kind === "gold" || c.kind === "relic", c.opened) });
    }
    for (const pk of g.pickups) {
      list.push({ y: pk.y, fn: () => this.drawPickup(ctx, pk) });
    }
    for (const it of lvl.interactables) {
      if (it.kind === "merchant") list.push({ y: it.y + 6, fn: () => this.drawMerchant(ctx, it.x, it.y) });
    }
    for (const e of g.enemies) {
      list.push({ y: e.y, fn: () => this.drawEnemy(ctx, e) });
    }
    list.push({ y: g.player.y, fn: () => this.drawPlayer(ctx) });
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.fn();

    this.drawZones(ctx);
    this.drawParticles(ctx);
    this.drawTexts(ctx);
    this.drawLights(ctx);

    if (g.save.settings.debug) this.drawDebug(ctx);

    ctx.restore();

    // overlays de tela
    this.drawScreenOverlays(ctx);

    // fade de transição
    if (g.transition?.active) {
      const tr = g.transition;
      const a = tr.t < 0.42 ? tr.t / 0.42 : Math.max(0, 1 - (tr.t - 0.42) / 0.53);
      ctx.fillStyle = `rgba(4,2,8,${Math.min(1, a)})`;
      ctx.fillRect(0, 0, g.cssW, g.cssH);
    }
  }

  // ---------------- Camada estática ----------------
  private buildStaticLayer(): HTMLCanvasElement {
    const g = this.g;
    const lvl = g.level!;
    const W = lvl.wTiles * TILE;
    const H = lvl.hTiles * TILE;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    const theme = THEMES[lvl.theme];

    // chão por tile
    for (let ty = 0; ty < lvl.hTiles; ty++) {
      for (let tx = 0; tx < lvl.wTiles; tx++) {
        const t = lvl.tiles[ty * lvl.wTiles + tx];
        const x = tx * TILE;
        const y = ty * TILE;
        if (t === 1 || t === 3) {
          const checker = (tx * 7 + ty * 13) % 5 === 0;
          ctx.fillStyle = checker ? theme.floorB : theme.floorA;
          ctx.fillRect(x, y, TILE, TILE);
          // Textura e fragmentos reais do tileset CC0 da Kenney, integrados
          // sobre a paleta do bioma para manter legibilidade e unidade visual.
          const seed = (tx * 73856093) ^ (ty * 19349663);
          EnvironmentAssets.drawFloorTexture(ctx, x, y, lvl.theme, seed);
          ctx.fillStyle = theme.floorLine;
          ctx.globalAlpha = 0.5;
          const r1 = (seed & 31) / 31;
          ctx.fillRect(x + 4 + r1 * 20, y + 6 + ((seed >> 8) & 15), 2, 2);
          ctx.fillRect(x + 10 + ((seed >> 4) & 12), y + 18 + ((seed >> 12) & 9), 2, 2);
          ctx.globalAlpha = 1;
          // junta do tile
          ctx.strokeStyle = "rgba(0,0,0,0.18)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
          if (t === 3) this.drawHazardBase(ctx, x, y, lvl.theme);
        } else if (t === 2) {
          // parede em massa
          ctx.fillStyle = theme.wallDark;
          ctx.fillRect(x, y, TILE, TILE);
          const seed = (tx * 12345 + ty * 6789) % 100;
          ctx.fillStyle = theme.wall;
          ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 3);
          ctx.fillStyle = theme.wallTop;
          ctx.globalAlpha = 0.5;
          ctx.fillRect(x + 1, y + 1, TILE - 2, 4);
          ctx.globalAlpha = 1;
          if (seed < 18) {
            ctx.fillStyle = "rgba(0,0,0,0.25)";
            ctx.fillRect(x + 6 + (seed % 12), y + 10 + (seed % 8), 8, 2);
          }
        }
      }
    }

    // bordas elevadas das paredes voltadas ao chão
    for (let ty = 0; ty < lvl.hTiles; ty++) {
      for (let tx = 0; tx < lvl.wTiles; tx++) {
        const t = lvl.tiles[ty * lvl.wTiles + tx];
        if (t !== 2) continue;
        const below = ty + 1 < lvl.hTiles ? lvl.tiles[(ty + 1) * lvl.wTiles + tx] : 0;
        if (below === 1 || below === 3) {
          const x = tx * TILE;
          const y = ty * TILE;
          ctx.fillStyle = theme.wallDark;
          ctx.fillRect(x, y + TILE - 10, TILE, 10);
          ctx.fillStyle = theme.wall;
          ctx.fillRect(x, y + TILE - 12, TILE, 5);
          ctx.fillStyle = theme.wallTop;
          ctx.fillRect(x, y + TILE - 13, TILE, 2);
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.fillRect(x, y + TILE - 2, TILE, 2);
        }
      }
    }

    // decorações de chão temáticas
    this.drawFloorDecals(ctx);

    // decor items
    for (const d of lvl.decor) this.drawDecor(ctx, d);

    return c;
  }

  private drawHazardBase(ctx: CanvasRenderingContext2D, x: number, y: number, theme: string): void {
    if (theme === "tartarus") {
      ctx.fillStyle = "#3a0f08";
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#ff5a1d";
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x + 3, y + 8, TILE - 6, 5);
      ctx.fillRect(x + 8, y + 18, TILE - 14, 4);
      ctx.fillStyle = "#ffd23d";
      ctx.fillRect(x + 8, y + 9, 6, 2);
      ctx.globalAlpha = 1;
    } else if (theme === "sanctuary") {
      ctx.fillStyle = "#0e2a1e";
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#2fae6e";
      ctx.globalAlpha = 0.7;
      ctx.fillRect(x + 2, y + 6, TILE - 4, 6);
      ctx.fillRect(x + 6, y + 18, TILE - 12, 5);
      ctx.fillStyle = "#7dffb0";
      ctx.fillRect(x + 9, y + 8, 3, 2);
      ctx.globalAlpha = 1;
    } else if (theme === "olympus") {
      ctx.fillStyle = "#1a2350";
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#5a7dff";
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x + 4, y + 10, TILE - 8, 3);
      ctx.fillRect(x + 10, y + 20, TILE - 16, 3);
      ctx.globalAlpha = 1;
    }
  }

  private drawFloorDecals(ctx: CanvasRenderingContext2D): void {
    const lvl = this.g.level!;
    const theme = lvl.theme;
    ctx.save();
    if (theme === "crete") {
      // mosaicos no centro das salas
      for (const room of lvl.rooms) {
        if (room.kind === "treasure") continue;
        const cx = (room.tx + room.tw / 2) * TILE;
        const cy = (room.ty + room.th / 2) * TILE;
        ctx.strokeStyle = "rgba(216,178,90,0.35)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(216,178,90,0.18)";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 16);
        ctx.lineTo(cx + 16, cy);
        ctx.lineTo(cx, cy + 16);
        ctx.lineTo(cx - 16, cy);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme === "sanctuary") {
      // runas verdes
      for (const room of lvl.rooms) {
        const cx = (room.tx + room.tw / 2) * TILE;
        const cy = (room.ty + room.th / 2) * TILE;
        ctx.strokeStyle = "rgba(125,255,176,0.25)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 40, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40, 3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (theme === "olympus") {
      // filetes dourados
      ctx.strokeStyle = "rgba(244,217,139,0.22)";
      ctx.lineWidth = 2;
      for (const room of lvl.rooms) {
        const x = room.tx * TILE + 10;
        const y = room.ty * TILE + 10;
        const w = room.tw * TILE - 20;
        const h = room.th * TILE - 20;
        ctx.strokeRect(x, y, w, h);
      }
    } else {
      // rachaduras de lava no Tártaro
      for (const room of lvl.rooms) {
        if (room.kind === "treasure") continue;
        const cx = (room.tx + room.tw / 2) * TILE;
        const cy = (room.ty + room.th / 2) * TILE;
        ctx.strokeStyle = "rgba(255,90,29,0.4)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 60, cy + 30);
        ctx.lineTo(cx - 20, cy + 8);
        ctx.lineTo(cx + 10, cy + 22);
        ctx.lineTo(cx + 55, cy - 6);
        ctx.stroke();
      }
    }
    // A restrained, low-alpha mythic emblem breaks up large floor expanses;
    // it is atmospheric decoration only and leaves the room map untouched.
    const sigil = theme === "crete" ? "temple"
      : theme === "sanctuary" ? "poison"
        : theme === "olympus" ? "thunder" : "trident";
    const emblem = Sprites.prop(sigil, 0);
    for (let i = 0; i < lvl.rooms.length; i += 2) {
      const room = lvl.rooms[i];
      const cx = (room.tx + room.tw / 2) * TILE;
      const cy = (room.ty + room.th / 2) * TILE;
      ctx.globalAlpha = 0.1;
      ctx.drawImage(emblem, cx - 19, cy - 19, 38, 38);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ---------------- Decor procedural ----------------
  private drawDecor(ctx: CanvasRenderingContext2D, d: DecorItem): void {
    if (EnvironmentAssets.drawDecor(ctx, d)) return;
    const x = d.x;
    const y = d.y;
    const s = d.scale;
    const rnd = mulberry(d.seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    switch (d.kind) {
      case "rubble":
      case "rubble_m": {
        const col = d.kind === "rubble_m" ? "#9aa0b8" : "#5a4636";
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.beginPath();
        ctx.ellipse(0, 4, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.fillRect(-12, -4, 9, 8);
        ctx.fillRect(-2, -8, 11, 12);
        ctx.fillRect(9, -2, 6, 6);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(-2, -8, 11, 3);
        break;
      }
      case "skull":
        ctx.fillStyle = "#e6dfc8";
        ctx.fillRect(-6, -8, 12, 10);
        ctx.fillRect(-4, 2, 8, 4);
        ctx.fillStyle = "#14100c";
        ctx.fillRect(-4, -4, 3, 3);
        ctx.fillRect(1, -4, 3, 3);
        break;
      case "chain": {
        ctx.strokeStyle = "#6e6a78";
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(0, -16 + i * 7, 4, 5, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
      case "crack":
      case "crack_g": {
        ctx.strokeStyle = d.kind === "crack_g" ? "rgba(154,216,255,0.7)" : "rgba(255,110,40,0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, 6);
        ctx.lineTo(-4, 0);
        ctx.lineTo(2, 4);
        ctx.lineTo(14, -6);
        ctx.stroke();
        break;
      }
      case "column":
      case "column_g": {
        const gold = d.kind === "column_g";
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.beginPath();
        ctx.ellipse(0, 6, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = gold ? "#c9b27a" : "#7a6a48";
        ctx.fillRect(-9, -34, 18, 40);
        ctx.fillStyle = gold ? "#f4d98b" : "#9a8a62";
        ctx.fillRect(-11, -40, 22, 8);
        ctx.fillRect(-11, 4, 22, 6);
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.fillRect(-3, -32, 2, 36);
        ctx.fillRect(3, -32, 2, 36);
        break;
      }
      case "statue":
      case "statue_p":
      case "statue_g": {
        const petr = d.kind === "statue_p";
        const god = d.kind === "statue_g";
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(0, 8, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = petr ? "#5f7a6c" : god ? "#d8d2c0" : "#8a7a5e";
        ctx.fillRect(-10, 0, 20, 8);
        ctx.fillRect(-7, -22, 14, 24);
        ctx.beginPath();
        ctx.arc(0, -28, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = petr ? "#46604f" : god ? "#f4d98b" : "#6a5a40";
        ctx.fillRect(-9, -16, 4, 14);
        ctx.fillRect(5, -16, 4, 14);
        if (god) {
          ctx.fillStyle = "#f4d98b";
          ctx.fillRect(-8, -34, 16, 3);
        }
        break;
      }
      case "mosaic":
        ctx.fillStyle = "rgba(216,178,90,0.35)";
        ctx.fillRect(-10, -10, 8, 8);
        ctx.fillRect(2, -2, 8, 8);
        ctx.fillStyle = "rgba(120,90,200,0.3)";
        ctx.fillRect(2, -10, 8, 8);
        ctx.fillRect(-10, -2, 8, 8);
        break;
      case "plant": {
        ctx.strokeStyle = "#2c7a4e";
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(0, 6);
          ctx.quadraticCurveTo(i * 6, -6, i * 9, -16 - rnd() * 6);
          ctx.stroke();
        }
        ctx.fillStyle = "#3fae6e";
        for (let i = 0; i < 5; i++) ctx.fillRect(-12 + rnd() * 24, -18 + rnd() * 20, 4, 3);
        break;
      }
      case "flower":
        ctx.strokeStyle = "#2c7a4e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(0, -10);
        ctx.stroke();
        ctx.fillStyle = "#c77dff";
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 4, -12 + Math.sin(a) * 4, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#ffd23d";
        ctx.beginPath();
        ctx.arc(0, -12, 2.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "mushroom":
        ctx.fillStyle = "#d8d2c0";
        ctx.fillRect(-2, -4, 4, 10);
        ctx.fillStyle = "#7dffb0";
        ctx.beginPath();
        ctx.arc(0, -5, 8, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#0e2a1e";
        ctx.fillRect(-4, -8, 2, 2);
        ctx.fillRect(2, -7, 2, 2);
        break;
      case "candle":
        ctx.fillStyle = "#e8e2d0";
        ctx.fillRect(-2, -8, 4, 12);
        ctx.fillStyle = `rgba(255,200,90,${0.7 + 0.3 * Math.sin(performance.now() / 120 + d.seed)})`;
        ctx.beginPath();
        ctx.arc(0, -11, 2.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "banner":
        ctx.fillStyle = "#5a1020";
        ctx.fillRect(-3, -30, 6, 36);
        ctx.fillStyle = "#d8b25a";
        ctx.fillRect(-3, -30, 6, 4);
        ctx.beginPath();
        ctx.moveTo(-3, 6);
        ctx.lineTo(0, 12);
        ctx.lineTo(3, 6);
        ctx.fill();
        break;
      case "carpet":
        ctx.fillStyle = "rgba(120,30,50,0.55)";
        ctx.fillRect(-26, -10, 52, 20);
        ctx.strokeStyle = "rgba(216,178,90,0.7)";
        ctx.lineWidth = 2;
        ctx.strokeRect(-24, -8, 48, 16);
        break;
      case "vase":
        ctx.fillStyle = "#8a6a3f";
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#a8844f";
        ctx.fillRect(-4, -12, 8, 4);
        break;
      case "crate":
        ctx.fillStyle = "#6b4a2b";
        ctx.fillRect(-10, -10, 20, 20);
        ctx.strokeStyle = "#4a3218";
        ctx.lineWidth = 2;
        ctx.strokeRect(-10, -10, 20, 20);
        ctx.beginPath();
        ctx.moveTo(-10, -10);
        ctx.lineTo(10, 10);
        ctx.moveTo(10, -10);
        ctx.lineTo(-10, 10);
        ctx.stroke();
        break;
      case "cloud":
        ctx.fillStyle = "rgba(200,210,240,0.16)";
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(-14, 4, 16, 8, 0, 0, Math.PI * 2);
        ctx.ellipse(16, 4, 18, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "prometheus": {
        // chama gigante da estátua
        const fl = 1 + Math.sin(performance.now() / 130) * 0.15;
        const grad = ctx.createRadialGradient(0, -30, 2, 0, -30, 46 * fl);
        grad.addColorStop(0, "rgba(255,240,190,0.95)");
        grad.addColorStop(0.4, "rgba(255,150,50,0.6)");
        grad.addColorStop(1, "rgba(255,90,20,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, -30, 46 * fl, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffd23d";
        ctx.beginPath();
        ctx.moveTo(0, -52 * fl);
        ctx.quadraticCurveTo(10, -34, 0, -20);
        ctx.quadraticCurveTo(-10, -34, 0, -52 * fl);
        ctx.fill();
        break;
      }
      default:
        break;
    }
    ctx.restore();
  }

  // ---------------- Sólidos com volume ----------------
  private drawSolid(ctx: CanvasRenderingContext2D, s: Solid): void {
    const time = performance.now() / 1000;
    const cx = s.x + s.w / 2;
    const baseY = s.y + s.h;
    // sombra
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2, s.w * 0.55, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (s.kind === "pillar") {
      const h = s.height;
      const top = baseY - h;
      ctx.fillStyle = "#00000033";
      ctx.fillRect(cx - 11, top + 6, 22, h - 6);
      ctx.fillStyle = "#8a7a5e";
      ctx.fillRect(cx - 9, top + 8, 18, h - 10);
      ctx.fillStyle = "#a89878";
      ctx.fillRect(cx - 9, top + 8, 5, h - 10);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(cx + 4, top + 8, 5, h - 10);
      // caneluras
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(cx - 4, top + 10, 2, h - 14);
      ctx.fillRect(cx + 2, top + 10, 2, h - 14);
      // capital e base
      ctx.fillStyle = "#d8c8a0";
      ctx.fillRect(cx - 13, top, 26, 9);
      ctx.fillStyle = "#f0e4c4";
      ctx.fillRect(cx - 13, top, 26, 3);
      ctx.fillStyle = "#6a5a40";
      ctx.fillRect(cx - 12, baseY - 8, 24, 8);
      ctx.fillStyle = "#a89878";
      ctx.fillRect(cx - 12, baseY - 8, 24, 3);
      return;
    }
    if (s.kind === "brazier") {
      ctx.fillStyle = "#3a2a1c";
      ctx.fillRect(cx - 6, baseY - 18, 12, 16);
      ctx.fillStyle = "#5a4326";
      ctx.fillRect(cx - 11, baseY - 24, 22, 8);
      ctx.fillStyle = "#2c1d10";
      ctx.fillRect(cx - 9, baseY - 22, 18, 4);
      const fl = 1 + Math.sin(time * 11 + s.uid!) * 0.22;
      const grad = ctx.createRadialGradient(cx, baseY - 30, 2, cx, baseY - 30, 26 * fl);
      grad.addColorStop(0, "rgba(255,240,190,0.95)");
      grad.addColorStop(0.45, s.light || "#ff8a3d");
      grad.addColorStop(1, "rgba(255,90,20,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, baseY - 30, 24 * fl, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd23d";
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 42 * fl);
      ctx.quadraticCurveTo(cx + 7, baseY - 30, cx, baseY - 22);
      ctx.quadraticCurveTo(cx - 7, baseY - 30, cx, baseY - 42 * fl);
      ctx.fill();
      return;
    }
    if (s.kind === "counter") {
      ctx.fillStyle = "#4a2f18";
      ctx.fillRect(s.x, s.y + 6, s.w, s.h - 6);
      ctx.fillStyle = "#6b4a2b";
      ctx.fillRect(s.x + 3, s.y + 9, s.w - 6, s.h - 12);
      ctx.fillStyle = "#8a6a3f";
      ctx.fillRect(s.x - 4, s.y, s.w + 8, 10);
      ctx.fillStyle = "#d8b25a";
      ctx.fillRect(s.x - 4, s.y, s.w + 8, 2);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(s.x + 12 + i * 64, s.y + 14, 2, s.h - 18);
      }
      return;
    }
    if (s.kind === "altar") {
      ctx.fillStyle = "#4a4058";
      ctx.fillRect(s.x, s.y + 4, s.w, s.h - 4);
      ctx.fillStyle = "#6a5f80";
      ctx.fillRect(s.x + 3, s.y + 7, s.w - 6, s.h - 10);
      ctx.fillStyle = "#f4d98b";
      ctx.fillRect(cx - 8, s.y - 6, 16, 4);
      const fl = 1 + Math.sin(time * 6) * 0.2;
      const grad = ctx.createRadialGradient(cx, s.y - 14, 2, cx, s.y - 14, 30 * fl);
      grad.addColorStop(0, "rgba(255,240,190,0.9)");
      grad.addColorStop(0.5, "rgba(244,217,139,0.4)");
      grad.addColorStop(1, "rgba(244,217,139,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, s.y - 14, 30 * fl, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (s.kind === "rack") {
      ctx.fillStyle = "#3a2814";
      ctx.fillRect(s.x + 2, s.y, 6, s.h);
      ctx.fillRect(s.x + s.w - 8, s.y, 6, s.h);
      ctx.fillRect(s.x, s.y + 4, s.w, 5);
      // armas expostas
      for (let i = 0; i < 3; i++) {
        const wx = s.x + 12 + i * 20;
        ctx.fillStyle = "#c9d2e8";
        ctx.fillRect(wx, s.y - 12, 3, 22);
        ctx.fillStyle = "#d8b25a";
        ctx.fillRect(wx - 3, s.y + 8, 9, 3);
        ctx.fillStyle = "#5a3d22";
        ctx.fillRect(wx + 0.5, s.y + 11, 2, 8);
      }
      return;
    }
    if (s.kind === "dummy") {
      ctx.fillStyle = "#6b4a2b";
      ctx.fillRect(cx - 3, s.y + 6, 6, s.h - 6);
      ctx.fillStyle = "#b89a62";
      ctx.beginPath();
      ctx.arc(cx, s.y + 4, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7c1f2b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, s.y + 4, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, s.y + 4, 3, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    if (s.kind === "statue") {
      const h = s.height;
      const top = baseY - h;
      ctx.fillStyle = "#5a4a68";
      ctx.fillRect(s.x - 6, baseY - 12, s.w + 12, 12);
      ctx.fillStyle = "#7a6a8c";
      ctx.fillRect(cx - 12, top + 18, 24, h - 26);
      ctx.fillStyle = "#9a8ab0";
      ctx.beginPath();
      ctx.arc(cx, top + 12, 9, 0, Math.PI * 2);
      ctx.fill();
      // manto
      ctx.fillStyle = "#5a1020";
      ctx.beginPath();
      ctx.moveTo(cx - 12, top + 22);
      ctx.lineTo(cx + 12, top + 22);
      ctx.lineTo(cx + 16, baseY - 12);
      ctx.lineTo(cx - 16, baseY - 12);
      ctx.closePath();
      ctx.fill();
      // braço erguido com chama
      ctx.strokeStyle = "#9a8ab0";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx + 8, top + 26);
      ctx.lineTo(cx + 18, top + 2);
      ctx.stroke();
      return;
    }
    if (s.kind === "throne") {
      ctx.fillStyle = "#6a5426";
      ctx.fillRect(s.x - 10, s.y - 10, s.w + 20, s.h + 10);
      ctx.fillStyle = "#d8b25a";
      ctx.fillRect(s.x - 10, s.y - 10, s.w + 20, 8);
      ctx.fillRect(s.x - 14, s.y - 18, 10, s.h + 18);
      ctx.fillRect(s.x + s.w + 4, s.y - 18, 10, s.h + 18);
      ctx.fillStyle = "#7c1f2b";
      ctx.fillRect(s.x, s.y + 6, s.w, s.h - 6);
      ctx.fillStyle = "#f4d98b";
      for (let i = 0; i < 5; i++) ctx.fillRect(s.x + 6 + i * 16, s.y - 16, 4, 8);
      return;
    }
    // block genérico
    ctx.fillStyle = "#4a3a2c";
    ctx.fillRect(s.x, s.y + 4, s.w, s.h - 4);
    ctx.fillStyle = "#6b563e";
    ctx.fillRect(s.x + 2, s.y + 6, s.w - 4, s.h - 8);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(s.x + 2, s.y + 6, s.w - 4, 3);
  }

  // ---------------- Baús / pickups / portal ----------------
  private drawChest(ctx: CanvasRenderingContext2D, cx: number, bottomY: number, gold: boolean, opened: boolean): void {
    const img = Sprites.prop(gold ? "chest_gold" : "chest", opened ? 1 : 0);
    const w = 54;
    const h = 42;
    ctx.drawImage(img, cx - w / 2, bottomY - h, w, h);
    if (gold && !opened) {
      const crest = Sprites.prop("relic", 0);
      ctx.drawImage(crest, cx - 7, bottomY - 26, 14, 14);
    }
    if (!opened) {
      const a = 0.4 + 0.3 * Math.sin(performance.now() / 300);
      ctx.fillStyle = gold ? `rgba(255,210,90,${a})` : `rgba(255,230,170,${a * 0.6})`;
      ctx.beginPath();
      ctx.arc(cx, bottomY - h + 14, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPickup(ctx: CanvasRenderingContext2D, pk: import("./types").Pickup): void {
    const bob = Math.sin(pk.t * 6) * 2;
    if (pk.kind === "coin") {
      const frame = Math.floor(pk.t * 8) % 4;
      const img = Sprites.prop("coin", frame);
      ctx.drawImage(img, pk.x - 12, pk.y - 14 + bob, 24, 30);
    } else if (pk.kind === "potion") {
      const img = Sprites.prop("potion", 0);
      ctx.drawImage(img, pk.x - 12, pk.y - 16 + bob, 24, 28);
    } else if (pk.kind === "heart") {
      const img = Sprites.prop("heart", 0);
      ctx.drawImage(img, pk.x - 12, pk.y - 12 + bob, 24, 24);
    }
  }

  private drawPortals(ctx: CanvasRenderingContext2D): void {
    const g = this.g;
    const time = performance.now() / 1000;
    for (const it of g.level?.interactables || []) {
      if (it.kind !== "portal") continue;
      const { x, y } = it;
      const active = it.enabled;
      // base
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(x, y + 18, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // arco de pedra
      ctx.strokeStyle = active ? "#d8b25a" : "#4a4058";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(x, y, 26, 34, 0, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = active ? "#f4d98b" : "#6a5f80";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 26, 34, 0, Math.PI, 0);
      ctx.stroke();
      if (active) {
        const grad = ctx.createRadialGradient(x, y, 4, x, y, 30);
        const pulse = 0.5 + 0.2 * Math.sin(time * 3);
        grad.addColorStop(0, `rgba(255,246,210,${pulse})`);
        grad.addColorStop(0.5, "rgba(244,217,139,0.35)");
        grad.addColorStop(1, "rgba(120,80,255,0.05)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(x, y + 2, 22, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        // runes orbitando
        for (let i = 0; i < 6; i++) {
          const a = time * 1.4 + (i / 6) * Math.PI * 2;
          ctx.fillStyle = "#fff3c4";
          ctx.fillRect(x + Math.cos(a) * 24 - 1.5, y + 2 + Math.sin(a) * 30 - 1.5, 3, 3);
        }
      } else {
        // portal adormecido: runa temporal discreta no chão (sem X)
        ctx.fillStyle = "rgba(10,8,18,0.55)";
        ctx.beginPath();
        ctx.ellipse(x, y + 12, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(180,160,220,0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -time * 12;
        ctx.beginPath();
        ctx.ellipse(x, y + 10, 15, 6.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // ---------------- Caronte (mercador) ----------------
  private drawMerchant(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const t = performance.now() / 1000;
    const bob = Math.sin(t * 2.2) * 1.6;
    // sombra
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y + bob);
    // manto / corpo
    ctx.fillStyle = "#241a33";
    ctx.beginPath();
    ctx.moveTo(-13, 8);
    ctx.quadraticCurveTo(-15, -14, 0, -18);
    ctx.quadraticCurveTo(15, -14, 13, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3a2a55";
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(-9, -10, 0, -14);
    ctx.quadraticCurveTo(9, -10, 8, 8);
    ctx.closePath();
    ctx.fill();
    // faixa dourada
    ctx.fillStyle = "#d8b25a";
    ctx.fillRect(-12, -2, 24, 3);
    // capuz
    ctx.fillStyle = "#1a1226";
    ctx.beginPath();
    ctx.arc(0, -20, 9, 0, Math.PI * 2);
    ctx.fill();
    // rosto pálido na sombra
    ctx.fillStyle = "#b8a8c8";
    ctx.beginPath();
    ctx.ellipse(0, -19, 5.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // olhos brilhantes
    const gl = 0.7 + 0.3 * Math.sin(t * 3);
    ctx.fillStyle = `rgba(255,210,120,${gl})`;
    ctx.fillRect(-3, -21, 1.8, 1.8);
    ctx.fillRect(1.4, -21, 1.8, 1.8);
    // barba
    ctx.fillStyle = "#d8d2e0";
    ctx.beginPath();
    ctx.moveTo(-4, -16);
    ctx.quadraticCurveTo(0, -6, 4, -16);
    ctx.quadraticCurveTo(2, -12, 0, -12);
    ctx.quadraticCurveTo(-2, -12, -4, -16);
    ctx.fill();
    // lanterna/moeda brilhante na mão
    const lx = 13;
    const ly = -6 + Math.sin(t * 3) * 1.5;
    const grad = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
    grad.addColorStop(0, "rgba(255,230,150,0.95)");
    grad.addColorStop(0.5, "rgba(255,170,60,0.4)");
    grad.addColorStop(1, "rgba(255,140,40,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd23d";
    ctx.beginPath();
    ctx.arc(lx, ly, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // remo encostado
    ctx.strokeStyle = "#6b4a2b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 8);
    ctx.lineTo(-18, -26);
    ctx.stroke();
    ctx.fillStyle = "#8a6a3f";
    ctx.fillRect(-21, -32, 6, 9);
    ctx.restore();
  }

  private drawDoors(ctx: CanvasRenderingContext2D): void {
    for (const d of this.g.level?.doors || []) {
      if (!d.locked) {
        // soleira
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(d.x, d.y + d.h / 2 - 3, d.w, 6);
        continue;
      }
      ctx.fillStyle = "#2c1d10";
      ctx.fillRect(d.x, d.y - 4, d.w, d.h + 8);
      ctx.fillStyle = "#6b4a2b";
      for (let i = 0; i < Math.max(2, Math.floor(d.w / 12)); i++) {
        const bx = d.x + 4 + i * 12;
        ctx.fillRect(bx, d.y - 2, 7, d.h + 4);
      }
      ctx.fillStyle = "#d8b25a";
      ctx.fillRect(d.x, d.y + d.h / 2 - 3, d.w, 6);
      ctx.fillStyle = "#fff3c4";
      ctx.fillRect(d.x + d.w / 2 - 3, d.y + d.h / 2 - 3, 6, 6);
    }
  }

  // ---------------- Actors ----------------
  private dirFor(facing: number): "down" | "up" | "side" {
    const c = Math.cos(facing);
    const s = Math.sin(facing);
    if (Math.abs(c) > Math.abs(s)) return "side";
    return s > 0 ? "down" : "up";
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const g = this.g;
    const p = g.player;
    if (p.dead && p.deadT <= 0) return;
    const dash = p.dodgeT > 0;
    const heading = dash ? Math.atan2(p.dodgeDirY, p.dodgeDirX)
      : p.moving && p.attackAnim <= 0 && p.blockT <= 0 ? p.moveAngle : p.facing;
    const dir = this.dirFor(heading);
    // walkT already advances by ten units per second while walking.
    const step = Math.floor(p.walkT) % 4;
    const frame = dash ? 1 : !p.moving ? 0 : dir === "side" ? [0, 2, 1, 2][step] : step;
    const flash = p.hitFlash > 0;
    const img = Sprites.actor("player", dir, frame, flash);
    const w = 52;
    const h = 52;

    // sombra
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    let alpha = 1;
    if (p.invulnT > 0 && p.dodgeT <= 0 && Math.floor(performance.now() / 80) % 2 === 0) alpha = 0.55;
    if ((p as unknown as { petrifyT?: number }).petrifyT && (p as unknown as { petrifyT: number }).petrifyT > 0) {
      // petrificado: tom cinza por cima
    }
    ctx.globalAlpha = alpha;
    if (dir === "side" && Math.cos(heading) < 0) {
      ctx.translate(p.x, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -w / 2, p.y - h + 12, w, h);
    } else {
      ctx.drawImage(img, p.x - w / 2, p.y - h + 12, w, h);
    }
    ctx.restore();

    // petrificação overlay
    const petr = (p as unknown as { petrifyT?: number }).petrifyT || 0;
    if (petr > 0) {
      ctx.fillStyle = "rgba(150,180,170,0.55)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 16, 15, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // escudo (bloqueio ativo)
    if (p.blockT > 0) {
      const a = p.facing;
      const sx = p.x + Math.cos(a) * 20;
      const sy = p.y - 12 + Math.sin(a) * 20;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a);
      ctx.fillStyle = "rgba(255,233,168,0.85)";
      ctx.beginPath();
      ctx.ellipse(6, 0, 8, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff3c4";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    // escudo absorção
    if (p.shield > 0) {
      ctx.strokeStyle = `rgba(154,216,255,${0.5 + 0.2 * Math.sin(performance.now() / 150)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 14, 20, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // arma desenhada na mão durante ataque / always
    const ready = p.attackAnim > 0 || p.blockT > 0;
    const left = dir === "side" && Math.cos(heading) < 0;
    const grip = ready ? p.x : p.x + (left ? -10 : 10);
    const weaponAngle = ready ? p.facing : left ? Math.PI - .32 : .32;
    this.drawWeaponInHand(ctx, grip, p.y - 12, weaponAngle, p.attackAnim > 0, p.attackAnim, g.run?.weapons[g.run.active] || "sword_exile", this.dirFor(p.facing));
  }

  private drawWeaponInHand(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, attacking: boolean, anim: number, wid: string, dir: "down" | "up" | "side"): void {
    const w = WEAPONS[wid];
    if (!w) return;
    let a = angle;
    if (attacking) {
      const prog = 1 - anim / 0.25;
      a = angle - 0.9 + Math.max(0, Math.min(1, prog)) * 1.8;
    } else if (dir === "up") {
      a = angle;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    const col = w.color;
    // Licensed local silhouettes replace the plain weapon shapes for the major
    // divine arms; swing timing and hitbox logic stay exactly as before.
    const armIcon = wid.includes("bow") || wid === "shield_athena"
      ? null
      : wid.includes("axe") ? "battle-axe"
        : wid.includes("trident") ? "trident"
          : wid.includes("scepter") ? "thunder" : "weapon";
    if (armIcon) {
      const image = Sprites.prop(armIcon, 0);
      ctx.drawImage(image, 6, -12, 28, 24);
      ctx.restore();
      return;
    }
    if (wid.includes("bow")) {
      ctx.strokeStyle = "#6b4a2b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(14, 0, 13, -1.2, 1.2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(230,240,255,0.8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(14 + Math.cos(-1.2) * 13, Math.sin(-1.2) * 13);
      ctx.lineTo(14 + Math.cos(1.2) * 13, Math.sin(1.2) * 13);
      ctx.stroke();
    } else if (wid === "daggers_hydra") {
      ctx.fillStyle = col;
      ctx.fillRect(10, -2, 16, 4);
      ctx.fillStyle = "#3a2c1c";
      ctx.fillRect(6, -2.5, 5, 5);
      ctx.fillStyle = "#2c7a4e";
      ctx.fillRect(24, -1, 4, 2);
    } else if (wid === "trident_poseidon") {
      ctx.fillStyle = "#7a5a35";
      ctx.fillRect(6, -1.5, 26, 3);
      ctx.fillStyle = col;
      ctx.fillRect(30, -6, 3, 12);
      ctx.fillRect(27, -6, 9, 2.5);
      ctx.fillRect(27, 3.5, 9, 2.5);
    } else if (wid === "axe_boreas") {
      ctx.fillStyle = "#5a3d22";
      ctx.fillRect(6, -1.5, 24, 3);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(26, -10);
      ctx.quadraticCurveTo(40, -4, 30, 2);
      ctx.quadraticCurveTo(34, -4, 26, -10);
      ctx.fill();
    } else if (wid === "scepter_underworld") {
      ctx.fillStyle = "#3a2a55";
      ctx.fillRect(8, -1.5, 24, 3);
      const gl = 0.7 + 0.3 * Math.sin(performance.now() / 200);
      ctx.fillStyle = col;
      ctx.globalAlpha = gl;
      ctx.beginPath();
      ctx.arc(34, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (wid === "shield_athena") {
      ctx.fillStyle = "#d8b25a";
      ctx.beginPath();
      ctx.ellipse(16, 0, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8a6a2f";
      ctx.beginPath();
      ctx.ellipse(16, 0, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // espadas
      const len = wid === "blade_hephaestus" ? 26 : 24;
      ctx.fillStyle = col;
      ctx.fillRect(10, -2, len, 4);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(10, -2, len, 1.4);
      ctx.fillStyle = "#d8b25a";
      ctx.fillRect(7, -5, 4, 10);
      ctx.fillStyle = "#3a2c1c";
      ctx.fillRect(4, -1.5, 4, 3);
      if (wid === "blade_hephaestus") {
        ctx.fillStyle = "#ff8a3d";
        ctx.fillRect(14, -1, 8, 2);
      }
    }
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy): void {
    if (e.dead && e.deathT <= 0) return;
    const isBoss = e.isBoss;
    const dir = this.dirFor(e.facing);
    const moving = Math.hypot(e.vx, e.vy) > 20 || (e.castData?.chargeT || 0) > 0;
    const flash = e.hitFlash > 0;
    const spriteAnimation: MonsterAnimation = e.dead ? "death"
      : flash ? "hurt"
        : e.state === "windup" || e.state === "attack" ? "attack"
          : moving ? "move" : "idle";
    const frame = spriteAnimation === "death"
      ? Math.floor((0.55 - e.deathT) * 11)
      : spriteAnimation === "attack" ? Math.floor(e.animT * 12)
        : spriteAnimation === "hurt" ? Math.floor(e.animT * 12)
          : moving ? Math.floor(e.animT * 8) % 4 : Math.floor(e.animT * 1.5) % 2;

    // sombra
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + (isBoss ? 8 : 4), e.r * (isBoss ? 1.1 : 0.95), e.r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // aura de elite
    if (e.elite) {
      const col = e.tint || "#ffd23d";
      const a = 0.25 + 0.15 * Math.sin(performance.now() / 200 + e.uid);
      const grad = ctx.createRadialGradient(e.x, e.y - e.r, 4, e.x, e.y - e.r, e.r * 2.1);
      grad.addColorStop(0, col + "55");
      grad.addColorStop(1, col + "00");
      ctx.fillStyle = grad;
      ctx.globalAlpha = a + 0.4;
      ctx.beginPath();
      ctx.arc(e.x, e.y - e.r * 0.6, e.r * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // anel
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 3, e.r + 4, (e.r + 4) * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    if (e.dead) ctx.globalAlpha = Math.max(0, e.deathT / 0.55);

    if (isBoss) {
      const id = e.bossId || "cerberus";
      const img = Sprites.boss(id, frame, flash);
      const scale = id === "zeus" ? 1.15 : id === "cerberus" ? 1.05 : 1.0;
      const w = img.width * scale;
      const h = img.height * scale;
      if (dir === "side" && Math.cos(e.facing) < 0) {
        ctx.translate(e.x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -w / 2, e.y - h + 26, w, h);
      } else {
        ctx.drawImage(img, e.x - w / 2, e.y - h + 26, w, h);
      }
      // aura da fase 3 de Zeus
      if (id === "zeus" && (e.phase || 1) >= 3) {
        ctx.strokeStyle = `rgba(168,85,247,${0.4 + 0.2 * Math.sin(performance.now() / 120)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y - 40, 70 + Math.sin(performance.now() / 200) * 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Enemy definitions resolve their dedicated sprite archetype. This also
      // prevents unknown IDs from silently rendering as Asterion's placeholder.
      const name = ENEMIES[e.defId]?.sprite || e.defId;
      const img = Sprites.actor(name, dir, frame, flash, spriteAnimation);
      const scale = e.scale || 1;
      const w = 52 * scale;
      const h = 52 * scale;
      if (dir === "side" && Math.cos(e.facing) < 0) {
        ctx.translate(e.x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -w / 2, e.y - h + 12, w, h);
      } else {
        ctx.drawImage(img, e.x - w / 2, e.y - h + 12, w, h);
      }
    }
    ctx.restore();

    // congelado
    if (e.status.freeze > 0) {
      ctx.fillStyle = "rgba(191,238,255,0.5)";
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - e.r * 0.7, e.r * 0.95, e.r * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // barra de vida pequena
    if (!isBoss && !e.dead && e.hp < e.maxHp) {
      const w = Math.max(34, e.r * 2.2);
      const x = e.x - w / 2;
      const y = e.y - e.r * 2 - (e.scale || 1) * 8;
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(x - 1, y - 1, w + 2, 6);
      ctx.fillStyle = "#3a0d14";
      ctx.fillRect(x, y, w, 4);
      ctx.fillStyle = e.elite ? "#c77dff" : "#e0384c";
      ctx.fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), 4);
    }

    // indicador de windup (exclamação sutil já coberto pelo telegraph)
    if (e.state === "windup" && !isBoss) {
      const a = 0.6 + 0.4 * Math.sin(performance.now() / 60);
      ctx.fillStyle = `rgba(255,90,90,${a})`;
      ctx.font = "900 16px Cinzel, serif";
      ctx.textAlign = "center";
      ctx.fillText("!", e.x, e.y - e.r * 2.4 - 6);
    }
  }

  // ---------------- Telegraphs / traps / fields ----------------
  private drawTelegraphs(ctx: CanvasRenderingContext2D): void {
    const time = performance.now() / 1000;
    for (const tg of this.g.telegraphs) {
      const p = 1 - tg.delay / tg.maxDelay;
      ctx.save();
      if (tg.shape === "circle") {
        ctx.fillStyle = tg.color;
        ctx.globalAlpha = 0.18 + p * 0.2;
        ctx.beginPath();
        ctx.ellipse(tg.x, tg.y, tg.r, tg.r * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = tg.color;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -time * 30;
        ctx.beginPath();
        ctx.ellipse(tg.x, tg.y, tg.r, tg.r * 0.82, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tg.shape === "cone") {
        ctx.fillStyle = tg.color;
        ctx.globalAlpha = 0.16 + p * 0.18;
        ctx.beginPath();
        ctx.moveTo(tg.x, tg.y);
        ctx.arc(tg.x, tg.y, tg.r, tg.angle - tg.arc / 2, tg.angle + tg.arc / 2);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = tg.color;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 6]);
        ctx.stroke();
      } else if (tg.shape === "line") {
        const dx = tg.x2 - tg.x;
        const dy = tg.y2 - tg.y;
        const len = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);
        ctx.translate(tg.x, tg.y);
        ctx.rotate(a);
        ctx.fillStyle = tg.color;
        ctx.globalAlpha = 0.16 + p * 0.2;
        ctx.fillRect(0, -tg.r, len, tg.r * 2);
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = tg.color;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 6]);
        ctx.strokeRect(0, -tg.r, len, tg.r * 2);
        // setas
        ctx.fillStyle = tg.color;
        for (let i = 1; i < 4; i++) {
          const ax = (len / 4) * i;
          ctx.beginPath();
          ctx.moveTo(ax, -8);
          ctx.lineTo(ax + 12, 0);
          ctx.lineTo(ax, 8);
          ctx.closePath();
          ctx.fill();
        }
      } else if (tg.shape === "rect") {
        ctx.translate(tg.x, tg.y);
        ctx.rotate(tg.angle);
        ctx.fillStyle = tg.color;
        ctx.globalAlpha = 0.2;
        ctx.fillRect(-tg.w / 2, -tg.h / 2, tg.w, tg.h);
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = tg.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(-tg.w / 2, -tg.h / 2, tg.w, tg.h);
      }
      ctx.restore();
    }
  }

  private drawTraps(ctx: CanvasRenderingContext2D): void {
    const g = this.g;
    const time = g.time;
    for (const t of g.level?.traps || []) {
      const phase = ((time + t.offset) % t.period) / t.period;
      const warning = phase > 0.4 && phase <= 0.55;
      const active = phase > 0.55 && phase < 0.85;
      if (t.kind === "spikes") {
        ctx.fillStyle = "#2c2418";
        ctx.fillRect(t.x, t.y + t.h * 0.4, t.w, t.h * 0.6);
        const n = Math.floor(t.w / 14);
        for (let i = 0; i < n; i++) {
          const sx = t.x + 6 + i * 14;
          const up = active ? 14 : warning ? 6 + Math.sin(time * 30) * 2 : 3;
          ctx.fillStyle = active ? "#e8e2d0" : "#8a8278";
          ctx.beginPath();
          ctx.moveTo(sx, t.y + t.h * 0.6);
          ctx.lineTo(sx + 5, t.y + t.h * 0.6 - up);
          ctx.lineTo(sx + 10, t.y + t.h * 0.6);
          ctx.closePath();
          ctx.fill();
        }
        if (warning) {
          ctx.strokeStyle = `rgba(255,80,80,${0.5 + 0.4 * Math.sin(time * 20)})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(t.x, t.y, t.w, t.h);
        }
      } else if (t.kind === "firevent") {
        ctx.fillStyle = "#241410";
        ctx.fillRect(t.x, t.y, t.w, t.h);
        ctx.fillStyle = "#5a2a18";
        for (let i = 0; i < 4; i++) ctx.fillRect(t.x + 6 + i * 22, t.y + 8, 12, t.h - 16);
        if (active) {
          for (let i = 0; i < 6; i++) {
            const fx = t.x + 8 + Math.random() * (t.w - 16);
            const fy = t.y + t.h / 2 - Math.random() * 30;
            ctx.fillStyle = Math.random() < 0.5 ? "#ff8a3d" : "#ffd23d";
            ctx.beginPath();
            ctx.arc(fx, fy, 5 + Math.random() * 5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (warning) {
          ctx.fillStyle = "rgba(255,120,40,0.3)";
          ctx.fillRect(t.x, t.y, t.w, t.h);
        }
      } else {
        ctx.fillStyle = "#10183a";
        ctx.fillRect(t.x, t.y, t.w, t.h);
        ctx.strokeStyle = active ? "#bfeaff" : "#5a7dff";
        ctx.lineWidth = 2;
        ctx.strokeRect(t.x + 1, t.y + 1, t.w - 2, t.h - 2);
        if (active) {
          ctx.strokeStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(t.x + 6, t.y + t.h - 6);
          ctx.lineTo(t.x + t.w * 0.4, t.y + 6);
          ctx.lineTo(t.x + t.w * 0.6, t.y + t.h - 8);
          ctx.lineTo(t.x + t.w - 6, t.y + 8);
          ctx.stroke();
        }
      }
    }
  }

  private drawFields(ctx: CanvasRenderingContext2D): void {
    for (const f of this.g.fields) {
      const a = Math.min(1, f.life / f.maxLife);
      const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.r);
      grad.addColorStop(0, f.color + "55");
      grad.addColorStop(0.7, f.color + "22");
      grad.addColorStop(1, f.color + "00");
      ctx.fillStyle = grad;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.r, f.r * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  private drawHazardsDynamic(_ctx: CanvasRenderingContext2D): void {
    // animado via partículas no ambiente; base estática já desenhada
  }

  // ---------------- Efeitos ----------------
  private drawZones(ctx: CanvasRenderingContext2D): void {
    // slashes são partículas do tipo slash
    for (const pt of this.g.particles) {
      if (pt.kind !== "slash") continue;
      const prog = 1 - pt.life / pt.maxLife;
      const alpha = 1 - prog;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.strokeStyle = pt.color;
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = 6 * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (0.55 + prog * 0.45), -pt.vrot / 2, pt.vrot / 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.globalAlpha = alpha * 0.7;
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const pt of this.g.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      if (pt.kind === "slash") continue;
      if (pt.kind === "ring") {
        const prog = 1 - a;
        ctx.strokeStyle = pt.color;
        ctx.globalAlpha = a * 0.9;
        ctx.lineWidth = 3 + 5 * (1 - prog);
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, pt.size * (0.2 + prog), pt.size * (0.2 + prog) * 0.82, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (pt.kind === "bolt") {
        ctx.strokeStyle = pt.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = 3;
        ctx.beginPath();
        let x = pt.x;
        let y = pt.y - pt.size;
        ctx.moveTo(x, y);
        while (y < pt.y) {
          x += (Math.random() - 0.5) * 18;
          y += 18;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (pt.kind === "smoke" || pt.kind === "ash") {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = a * 0.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.4 - a * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (pt.kind === "shard") {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = a;
        ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
        ctx.restore();
        ctx.globalAlpha = 1;
      } else if (pt.kind === "glow" || pt.kind === "spore") {
        const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size * 2.2);
        grad.addColorStop(0, pt.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.globalAlpha = a * 0.85;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = a;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        ctx.globalAlpha = 1;
      }
    }
  }

  private drawTexts(ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = "center";
    for (const t of this.g.texts) {
      const a = Math.min(1, t.life / t.maxLife * 1.6);
      ctx.globalAlpha = a;
      ctx.font = t.crit ? `900 ${t.size}px Cinzel, serif` : `700 ${t.size}px Rajdhani, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawLights(ctx: CanvasRenderingContext2D): void {
    const g = this.g;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const light = (x: number, y: number, r: number, color: string, a: number) => {
      const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = a;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    // jogador: chama de Prometeu
    light(g.player.x, g.player.y - 14, 130, "rgba(255,170,80,0.5)", 0.16);
    for (const s of g.level?.solids || []) {
      if (s.kind === "brazier" && !(s as unknown as { broken?: boolean }).broken) light(s.x + s.w / 2, s.y + s.h - 26, 120, s.light || "#ff8a3d", 0.22);
      if (s.kind === "altar") light(s.x + s.w / 2, s.y - 12, 90, "rgba(244,217,139,0.8)", 0.18);
      if (s.kind === "statue") light(s.x + s.w / 2 + 18, s.y + 6, 90, "rgba(255,150,60,0.8)", 0.2);
    }
    for (const pr of g.projectiles) {
      light(pr.x, pr.y, 46, pr.color, 0.28);
    }
    for (const f of g.fields) light(f.x, f.y, f.r * 1.1, f.color, 0.14);
    ctx.restore();
  }

  // ---------------- Overlays de tela ----------------
  private drawScreenOverlays(ctx: CanvasRenderingContext2D): void {
    const g = this.g;
    const w = g.cssW;
    const h = g.cssH;
    // vinheta
    const vg = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.35, w / 2, h * 0.5, h * 0.95);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    // low hp
    if (g.player.hp / g.player.maxHp < 0.3 && !g.player.dead) {
      const a = 0.25 + 0.18 * Math.sin(performance.now() / 220);
      const rg = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.75);
      rg.addColorStop(0, "rgba(160,10,20,0)");
      rg.addColorStop(1, `rgba(160,10,20,${a})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
    // petrify screen tint
    const petr = (g.player as unknown as { petrifyT?: number }).petrifyT || 0;
    if (petr > 0) {
      ctx.fillStyle = "rgba(125,255,176,0.12)";
      ctx.fillRect(0, 0, w, h);
    }
  }

  // ---------------- Debug ----------------
  private drawDebug(ctx: CanvasRenderingContext2D): void {
    const g = this.g;
    ctx.save();
    ctx.font = "700 12px monospace";
    // hurtbox jogador
    ctx.strokeStyle = "#39ff7a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(g.player.x, g.player.y, g.player.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#39ff7a";
    ctx.fillRect(g.player.x - 1, g.player.y - 1, 2, 2);
    // inimigos
    for (const e of g.enemies) {
      ctx.strokeStyle = e.isBoss ? "#ffd23d" : "#ff5a5a";
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillText(e.state, e.x + e.r + 2, e.y);
    }
    // zones
    ctx.strokeStyle = "#ffe9a8";
    for (const z of g.zones) {
      ctx.beginPath();
      if (z.shape === "circle") ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
      else if (z.shape === "arc") ctx.arc(z.x, z.y, z.r, z.angle - z.arc / 2, z.angle + z.arc / 2);
      else if (z.shape === "segment") {
        ctx.moveTo(z.x, z.y);
        ctx.lineTo(z.x2, z.y2);
      } else ctx.rect(z.x - z.w / 2, z.y - z.h / 2, z.w, z.h);
      ctx.stroke();
    }
    // solids
    ctx.strokeStyle = "#5aa8ff";
    for (const s of g.level?.solids || []) ctx.strokeRect(s.x, s.y, s.w, s.h);
    // painel
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(8, 8, 250, 118);
    ctx.fillStyle = "#7dff9b";
    const lines = [
      `FPS: ${g.fps}  (meta 60)`,
      `Player: ${Math.round(g.player.x)}, ${Math.round(g.player.y)}`,
      `Cena: ${g.scene} node=${g.nodeIndex}`,
      `Inimigos: ${g.enemies.length} Projéteis: ${g.projectiles.length}`,
      `Zones: ${g.zones.length} Tg: ${g.telegraphs.length}`,
      `Run: ${g.run?.weapons.join("/") || "-"}`,
      `Seed: ${g.runSeed}`,
      `Overlay: ${g.overlay || "-"}`,
    ];
    lines.forEach((l, i) => ctx.fillText(l, 16, 26 + i * 13));
    ctx.restore();
  }
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
