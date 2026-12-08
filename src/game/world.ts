// ============================================================
// OLYMPUS — Construção híbrida de níveis (manual + variação seeded)
// Cada fase: 3 salas interconectadas + alcova opcional de tesouro.
// ============================================================
import { Rng, TOTAL_NODES, nodeByIndex } from "./data";
import type { Chest, DecorItem, Door, Interactable, Level, NodeDef, RoomDef, Solid, Trap, Vec } from "./types";

export const TILE = 32;

class GridBuilder {
  w: number;
  h: number;
  tiles: Uint8Array;
  solids: Solid[] = [];
  doors: Door[] = [];
  chests: Chest[] = [];
  interactables: Interactable[] = [];
  traps: Trap[] = [];
  decor: DecorItem[] = [];
  private uidc = 1;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.tiles = new Uint8Array(w * h).fill(2); // tudo parede
  }
  id(): number {
    return this.uidc++;
  }
  idx(tx: number, ty: number): number {
    return ty * this.w + tx;
  }
  inB(tx: number, ty: number): boolean {
    return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h;
  }
  set(tx: number, ty: number, v: number): void {
    if (this.inB(tx, ty)) this.tiles[this.idx(tx, ty)] = v;
  }
  // escava um retângulo de chão (as bordas ficam como parede ao redor)
  room(x: number, y: number, w: number, h: number): void {
    for (let ty = y; ty < y + h; ty++) {
      for (let tx = x; tx < x + w; tx++) this.set(tx, ty, 1);
    }
  }
  corridorH(x1: number, x2: number, ty: number, thick = 3): void {
    const y0 = ty - ((thick - 1) >> 1);
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
      for (let y = y0; y < y0 + thick; y++) this.set(x, y, 1);
    }
  }
  corridorV(tx: number, y1: number, y2: number, thick = 3): void {
    const x0 = tx - ((thick - 1) >> 1);
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
      for (let x = x0; x < x0 + thick; x++) this.set(x, y, 1);
    }
  }
  hazardPatch(x: number, y: number, w: number, h: number): void {
    for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) this.set(tx, ty, 3);
  }
  addSolid(tx: number, ty: number, tw: number, th: number, kind: Solid["kind"], height: number, extra: Partial<Solid> = {}): Solid {
    const s: Solid = { uid: this.id(), x: tx * TILE, y: ty * TILE, w: tw * TILE, h: th * TILE, kind, height, ...extra };
    this.solids.push(s);
    return s;
  }
  addDoor(tx: number, ty: number, tw: number, th: number, vertical: boolean): Door {
    const d: Door = { uid: this.id(), x: tx * TILE, y: ty * TILE, w: tw * TILE, h: th * TILE, tx, ty, vertical, locked: false, gate: true };
    this.doors.push(d);
    return d;
  }
  addChest(tx: number, ty: number, kind: Chest["kind"], lootKind: Chest["lootKind"], lootRef: string, amount: number): Chest {
    const c: Chest = { uid: this.id(), x: tx * TILE + 2, y: ty * TILE + TILE - 26, kind, opened: false, lootKind, lootRef, amount };
    this.chests.push(c);
    return c;
  }
  addInteractable(kind: Interactable["kind"], tx: number, ty: number, r: number, label: string, ref: string, enabled = true): Interactable {
    const it: Interactable = { uid: this.id(), kind, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, r, label, ref, enabled };
    this.interactables.push(it);
    return it;
  }
  addDecor(tx: number, ty: number, kind: string, scale = 1, seed = 0): void {
    this.decor.push({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, kind, scale, seed });
  }
  addTrap(tx: number, ty: number, tw: number, th: number, kind: Trap["kind"], period: number, offset: number): void {
    this.traps.push({ x: tx * TILE, y: ty * TILE, w: tw * TILE, h: th * TILE, period, offset, kind });
  }
  spawn(tx: number, ty: number): Vec {
    return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
  }
}

// ---------------- Composição de ondas ----------------
function wavesFor(nodeIndex: number, rng: Rng): string[][][] {
  // [salaA, salaB, salaC] -> cada sala tem uma lista de grupos (spawnados juntos)
  const table: Record<number, string[][][]> = {
    0: [
      [["skel_warrior", "skel_warrior"]],
      [["skel_warrior", "skel_warrior", "skel_archer"]],
      [["skel_warrior", "skel_archer", "ash_demon"]],
    ],
    2: [
      [["skel_warrior", "skel_archer"]],
      [["ash_demon", "skel_warrior", "skel_warrior"]],
      [["ash_demon", "ash_demon", "skel_archer", "skel_warrior"]],
    ],
    4: [
      [["bronze_soldier", "satyr"]],
      [["satyr", "satyr", "bronze_soldier"]],
      [["bronze_soldier", "bronze_soldier", "satyr"]],
    ],
    6: [
      [["satyr", "satyr", "satyr"]],
      [["bronze_soldier", "bronze_soldier", "stone_guardian"]],
      [["stone_guardian", "bronze_soldier", "satyr", "satyr"]],
    ],
    8: [
      [["poison_snake", "poison_snake"]],
      [["poison_snake", "poison_snake", "lesser_gorgon"]],
      [["lesser_gorgon", "poison_snake", "poison_snake", "petrified_sentinel"]],
    ],
    10: [
      [["poison_snake", "lesser_gorgon"]],
      [["lesser_gorgon", "lesser_gorgon", "petrified_sentinel"]],
      [["petrified_sentinel", "lesser_gorgon", "poison_snake", "poison_snake"]],
    ],
    12: [
      [["celestial_hoplite", "fallen_angel"]],
      [["celestial_hoplite", "storm_priest", "fallen_angel"]],
      [["fallen_angel", "fallen_angel", "celestial_hoplite"]],
    ],
    14: [
      [["celestial_hoplite", "fallen_angel"]],
      [["storm_priest", "storm_priest", "celestial_hoplite"]],
      [["celestial_hoplite", "celestial_hoplite", "storm_priest", "fallen_angel"]],
    ],
  };
  const base = table[nodeIndex] || table[0];
  // variação seeded: embaralha ordem de algumas composições
  return base.map((room) => room.map((group) => (rng.chance(0.5) ? rng.shuffle(group) : group)));
}

function eliteForRoom(nodeIndex: number, roomIdx: number, rng: Rng): number {
  // índice do inimigo que receberá variante elite (-1 nenhum)
  if (roomIdx === 1) return rng.int(0, 2);
  if (roomIdx === 2 && nodeIndex >= 6 && rng.chance(0.5)) return 0;
  return -1;
}

// Cada fase mantém seus três encontros e as mesmas recompensas, mas muda a
// posição vertical das câmaras, o cotovelo dos corredores e a galeria opcional.
type PhaseBox = [number, number, number, number]; // tx, ty, tw, th
interface PhaseLayout {
  a: PhaseBox;
  b: PhaseBox;
  c: PhaseBox;
  joinA: [number, number];
  joinB: [number, number];
  gallery: [number, number, number, number, number]; // x,y,w,h,connector x
}

const PHASE_LAYOUTS: PhaseLayout[] = [
  { a: [2, 5, 18, 14], b: [25, 4, 21, 16], c: [52, 5, 18, 14], joinA: [11, 11], joinB: [11, 11], gallery: [2, 1, 6, 3, 4] },
  { a: [2, 8, 18, 13], b: [25, 4, 18, 16], c: [52, 8, 18, 13], joinA: [13, 7], joinB: [7, 13], gallery: [11, 21, 7, 2, 14] },
  { a: [2, 4, 18, 18], b: [25, 9, 21, 12], c: [52, 4, 18, 17], joinA: [15, 14], joinB: [14, 8], gallery: [9, 1, 7, 3, 12] },
  { a: [2, 9, 18, 12], b: [25, 5, 21, 17], c: [52, 7, 18, 14], joinA: [12, 9], joinB: [9, 11], gallery: [2, 1, 7, 3, 5] },
  { a: [2, 5, 18, 15], b: [25, 7, 21, 14], c: [52, 3, 18, 18], joinA: [10, 13], joinB: [13, 9], gallery: [2, 21, 7, 2, 5] },
  { a: [2, 3, 18, 18], b: [25, 4, 21, 17], c: [52, 6, 18, 15], joinA: [15, 8], joinB: [8, 13], gallery: [12, 1, 7, 3, 15] },
  { a: [2, 9, 18, 13], b: [25, 9, 21, 12], c: [52, 4, 18, 17], joinA: [14, 13], joinB: [13, 8], gallery: [7, 21, 7, 2, 10] },
  { a: [2, 6, 18, 15], b: [25, 5, 21, 17], c: [52, 8, 18, 13], joinA: [10, 8], joinB: [8, 11], gallery: [2, 1, 7, 3, 5] },
];

// ---------------- Fases normais ----------------
export function buildPhase(node: NodeDef, seed: number): Level {
  const rng = new Rng(seed + node.index * 7919);
  const b = new GridBuilder(72, 24);
  const theme = node.theme;

  const layout = PHASE_LAYOUTS[Math.min(PHASE_LAYOUTS.length - 1, Math.floor(node.index / 2))];
  const [ax, ay, aw, ah] = layout.a;
  const [bx, by, bw, bh] = layout.b;
  const [cx, cy, cw, ch] = layout.c;
  const [galleryX, galleryY, galleryW, galleryH, galleryLinkX] = layout.gallery;

  // Três câmaras preservam exatamente os encontros/recompensas; os cotovelos
  // dos corredores variam por fase para quebrar o antigo eixo retilíneo.
  b.room(ax, ay, aw, ah);
  b.room(bx, by, bw, bh);
  b.room(cx, cy, cw, ch);
  b.corridorH(ax + aw - 1, bx + 1, layout.joinA[0], 3);
  b.corridorV(bx + 1, layout.joinA[0], layout.joinA[1], 3);
  b.corridorH(bx + bw - 1, cx + 1, layout.joinB[0], 3);
  b.corridorV(cx + 1, layout.joinB[0], layout.joinB[1], 3);

  // A alcova superior segue opcional e continua levando ao baú da fase.
  b.room(32, 1, 7, 3);
  b.corridorV(35, 3, by, 2);
  b.addDoor(ax + aw - 1, layout.joinA[0] - 1, 2, 3, false);
  b.addDoor(bx + bw - 1, layout.joinB[0] - 1, 2, 3, false);

  // Nicho seguro sem encontro: uma pequena rota lateral muda de posição em
  // cada fase, funcionando como pausa visual sem criar recompensa/mecânica.
  b.room(galleryX, galleryY, galleryW, galleryH);
  if (galleryY < ay) b.corridorV(galleryLinkX, galleryY + galleryH - 1, ay, 2);
  else b.corridorV(galleryLinkX, ay + ah - 1, galleryY, 2);
  const galleryRoom: RoomDef = {
    id: "REST", name: "Nicho de descanso", tx: galleryX, ty: galleryY, tw: galleryW, th: galleryH,
    kind: "safe", waves: [], eliteChance: 0, cleared: true, reward: "none",
  };

  const waves = wavesFor(node.index, rng);
  const rooms: RoomDef[] = [
    { id: "A", name: "Entrada", tx: ax, ty: ay, tw: aw, th: ah, kind: "entry", waves: waves[0], eliteChance: 0, cleared: false, reward: "none" },
    { id: "B", name: "Câmara de Combate", tx: bx, ty: by, tw: bw, th: bh, kind: "combat", waves: waves[1], eliteChance: 0.25, cleared: false, reward: "blessing" },
    { id: "T", name: "Alcova do Tesouro", tx: 32, ty: 1, tw: 7, th: 3, kind: "treasure", waves: [], eliteChance: 0, cleared: true, reward: "chest" },
    { id: "C", name: "Salão Final", tx: cx, ty: cy, tw: cw, th: ch, kind: "combat", waves: waves[2], eliteChance: 0.15, cleared: false, reward: "portal" },
    galleryRoom,
  ];

  // Pontos de referência continuam dentro das três salas e longe das portas.
  const spawnPoints: Vec[] = [];
  const combatBoxes: PhaseBox[] = [layout.a, layout.b, layout.c];
  waves.forEach((roomGroups, ri) => {
    const group = roomGroups[0] || [];
    const [rx, ry, rw, rh] = combatBoxes[ri];
    group.forEach((_, i) => {
      const sx = rx + rw * 0.76;
      const sy = ry + rh * (0.35 + (i % 3) * 0.13);
      spawnPoints.push(b.spawn(sx + rng.range(-0.8, 0.8), sy + rng.range(-0.7, 0.7)));
    });
  });

  // Spawn, hitboxes e colisões do jogador permanecem intocados.
  const playerSpawn = b.spawn(4, 12);

  // Pilares/obstáculos assimétricos: cada mapa recebe uma planta distinta,
  // mas deixa os eixos de passagem, o portal e as zonas de surgimento livres.
  const coverPatterns: [number, number][][] = [
    [[0.32, 0.27], [0.32, 0.74], [0.30, 0.31], [0.73, 0.69], [0.28, 0.27], [0.72, 0.72]],
    [[0.68, 0.28], [0.68, 0.72], [0.36, 0.30], [0.72, 0.72], [0.30, 0.68], [0.72, 0.30]],
    [[0.34, 0.30], [0.72, 0.70], [0.30, 0.30], [0.72, 0.70], [0.30, 0.70], [0.72, 0.28]],
    [[0.68, 0.30], [0.34, 0.72], [0.30, 0.70], [0.72, 0.30], [0.30, 0.29], [0.72, 0.70]],
    [[0.32, 0.70], [0.70, 0.30], [0.30, 0.32], [0.72, 0.70], [0.30, 0.70], [0.72, 0.30]],
    [[0.70, 0.28], [0.32, 0.70], [0.30, 0.30], [0.72, 0.32], [0.30, 0.30], [0.72, 0.70]],
    [[0.32, 0.28], [0.70, 0.72], [0.30, 0.70], [0.72, 0.30], [0.32, 0.70], [0.70, 0.30]],
    [[0.68, 0.30], [0.32, 0.70], [0.30, 0.30], [0.72, 0.70], [0.30, 0.70], [0.72, 0.30]],
  ];
  const pattern = coverPatterns[Math.floor(node.index / 2) % coverPatterns.length];
  const themeHeight = theme === "olympus" ? 52 : theme === "crete" ? 44 : theme === "sanctuary" ? 42 : 40;
  pattern.forEach(([rx, ry], i) => {
    const [tx, ty, tw, th] = combatBoxes[Math.floor(i / 2)];
    const px = Math.max(tx + 2, Math.min(tx + tw - 3, Math.round(tx + tw * rx)));
    const py = Math.max(ty + 2, Math.min(ty + th - 3, Math.round(ty + th * ry)));
    const kind: Solid["kind"] = theme === "tartarus" && i % 3 === 1 ? "block" : "pillar";
    b.addSolid(px, py, 1, 1, kind, themeHeight);
  });

  // Os quatro biomas mantêm seus perigos e sinais, reposicionados para a
  // geometria própria de cada fase em vez de repetirem coordenadas absolutas.
  if (theme === "tartarus") {
    b.hazardPatch(ax + 9, ay + ah - 3, 3, 1);
    b.hazardPatch(bx + 8, by + bh - 2, 4, 1);
    b.hazardPatch(cx + 3, cy + ch - 3, 3, 1);
    b.hazardPatch(cx + cw - 4, cy + 2, 2, 2);
  } else if (theme === "crete") {
    b.addTrap((cx + 4) * TILE, (cy + Math.max(3, Math.round(ch * 0.32))) * TILE, 2 * TILE, TILE, "spikes", 2.6, 0);
    b.addTrap((cx + 10) * TILE, (cy + Math.max(5, Math.round(ch * 0.68))) * TILE, 2 * TILE, TILE, "spikes", 2.6, 1.3);
  } else if (theme === "sanctuary") {
    b.hazardPatch(ax + 8, ay + ah - 3, 3, 1);
    b.hazardPatch(bx + 2, by + 3, 2, 2);
    b.hazardPatch(cx + 5, cy + ch - 3, 3, 1);
    b.hazardPatch(cx + cw - 4, cy + 3, 2, 2);
    b.addTrap((cx + 9) * TILE, (cy + Math.max(3, Math.round(ch * 0.36))) * TILE, 2 * TILE, TILE, "firevent", 3.0, 0.6);
  } else {
    b.addTrap((bx + Math.round(bw * 0.52)) * TILE, (by + Math.round(bh * 0.48)) * TILE, 2 * TILE, TILE, "lightning", 2.4, 0.2);
    b.addTrap((cx + Math.round(cw * 0.48)) * TILE, (cy + Math.round(ch * 0.62)) * TILE, 3 * TILE, TILE, "lightning", 2.4, 1.4);
  }

  const torchColor = theme === "tartarus" ? "#ff8a3d" : theme === "crete" ? "#ffc46b" : theme === "sanctuary" ? "#7dffb0" : "#ffe9a8";
  for (const [tx, ty, tw, th] of combatBoxes) {
    b.addSolid(tx + 1, ty + 1, 1, 1, "brazier", 22, { light: torchColor });
    b.addSolid(tx + tw - 2, ty + th - 2, 1, 1, "brazier", 22, { light: torchColor });
  }

  const decorByTheme: Record<string, string[]> = {
    tartarus: ["rubble", "skull", "chain", "crack"],
    crete: ["rubble", "column", "statue", "mosaic"],
    sanctuary: ["plant", "flower", "statue_p", "mushroom", "rubble"],
    olympus: ["column_g", "statue_g", "rubble_m", "cloud", "crack_g"],
  };
  for (let i = 0; i < 26; i++) {
    const [tx, ty, tw, th] = combatBoxes[rng.int(0, combatBoxes.length - 1)];
    b.addDecor(rng.int(tx + 1, tx + tw - 2), rng.int(ty + 1, ty + th - 2), rng.pick(decorByTheme[theme] || decorByTheme.tartarus), rng.range(0.8, 1.35), rng.int(0, 9999));
  }
  b.addDecor(galleryX + Math.floor(galleryW / 2), galleryY + Math.floor(galleryH / 2), theme === "crete" ? "vase" : "candle", 1.1, node.index * 97);

  // Baú da alcova: no nó 0 garante o Arco da Tempestade; depois variedade
  if (node.index === 0) {
    b.addChest(35, 2, "gold", "weapon", "bow_storm", 0);
  } else if (node.index === 4) {
    b.addChest(35, 2, "gold", "weapon", rng.pick(["daggers_hydra", "shield_athena"]), 0);
  } else if (node.index === 8) {
    b.addChest(35, 2, "gold", "weapon", rng.pick(["scepter_underworld", "axe_boreas"]), 0);
  } else if (node.index === 12) {
    b.addChest(35, 2, "gold", "relic", rng.pick(["celestial_shard", "phoenix_ashes", "depths_crown"]), 0);
  } else {
    b.addChest(35, 2, "bronze", "mixed", "", rng.int(25, 50));
  }
  // Baú extra no fim da sala C
  b.addChest(67, 16, "wood", "coins", "", rng.int(15, 30));

  // Portal de saída (desativado até concluir a sala C)
  const next = Math.min(TOTAL_NODES - 1, node.index + 1);
  const portal = b.addInteractable("portal", 66, 11, 30, "Portal para a próxima área", `node:${next}`, false);

  // Variantes de elite registradas via seed (engine consulta eliteAssign)
  const eliteAssign: Record<string, number> = {};
  (["A", "B", "C"] as const).forEach((k, ri) => {
    const ei = eliteForRoom(node.index, ri, rng);
    if (ei >= 0) eliteAssign[k] = ei;
  });
  (rooms[1] as RoomDef & { eliteAssign?: number }).eliteAssign = eliteAssign.B;
  (rooms[3] as RoomDef & { eliteAssign?: number }).eliteAssign = eliteAssign.C;

  return {
    nodeIndex: node.index,
    theme,
    wTiles: b.w,
    hTiles: b.h,
    tile: TILE,
    tiles: b.tiles,
    variant: node.index,
    rooms,
    solids: b.solids,
    doors: b.doors,
    chests: b.chests,
    interactables: b.interactables,
    traps: b.traps,
    spawnPoints,
    playerSpawn,
    portal,
    decor: b.decor,
    name: node.name,
    ambient: theme,
    hazardElement: theme === "tartarus" ? "fire" : theme === "sanctuary" ? "poison" : theme === "olympus" ? "lightning" : "physical",
  };
}

// ---------------- Lojas ----------------
export function buildShop(node: NodeDef, seed: number): Level {
  const rng = new Rng(seed + node.index * 104729);
  const b = new GridBuilder(26, 18);
  b.room(2, 3, 22, 13); // x2..23 y3..15
  // balcão do mercador
  b.addSolid(9, 6, 8, 1, "counter", 26);
  // mercador atrás do balcão (perto o suficiente para interação pelo lado do cliente)
  b.addInteractable("merchant", 13, 5, 42, "Falar com Caronte", "shop", true);
  // prateleiras / mercadorias decorativas
  b.addSolid(3, 4, 3, 1, "block", 30);
  b.addSolid(20, 4, 3, 1, "block", 30);
  b.addSolid(3, 12, 2, 1, "block", 26);
  b.addSolid(21, 12, 2, 1, "block", 26);
  // baú de relíquias decorativo
  b.addChest(4, 13, "relic", "coins", "", rng.int(20, 40));
  // braseiros quentes
  [
    [3, 4],
    [22, 4],
    [3, 14],
    [22, 14],
  ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 22, { light: "#ffb066" }));
  // tapete / decor
  for (let i = 0; i < 14; i++) b.addDecor(rng.int(3, 22), rng.int(4, 15), rng.pick(["carpet", "vase", "crate", "rubble"]), rng.range(0.9, 1.3), rng.int(0, 9999));
  // portal de saída (loja é segura: sempre aberto)
  const next = Math.min(TOTAL_NODES - 1, node.index + 1);
  const portal = b.addInteractable("portal", 21, 10, 30, `Seguir para ${nodeByIndex(next).name}`, `node:${next}`, true);
  // spawn do jogador na entrada (esquerda)
  const playerSpawn = b.spawn(4, 10);
  const rooms: RoomDef[] = [{ id: "SHOP", name: node.name, tx: 2, ty: 3, tw: 22, th: 13, kind: "safe", waves: [], eliteChance: 0, cleared: true, reward: "none" }];
  return {
    nodeIndex: node.index,
    theme: node.theme,
    wTiles: b.w,
    hTiles: b.h,
    tile: TILE,
    tiles: b.tiles,
    variant: node.index,
    rooms,
    solids: b.solids,
    doors: [],
    chests: b.chests,
    interactables: b.interactables,
    traps: [],
    spawnPoints: [],
    playerSpawn,
    portal,
    decor: b.decor,
    name: node.name,
    ambient: "shop",
    hazardElement: "physical",
  };
}

// ---------------- Arenas de chefe ----------------
export function buildBossArena(node: NodeDef, seed: number): Level {
  const rng = new Rng(seed + node.index * 15485863);
  const b = new GridBuilder(30, 22);
  b.room(2, 2, 26, 18); // x2..27 y2..19
  const bossId = node.boss || "cerberus";
  const rooms: RoomDef[] = [{ id: "BOSS", name: node.name, tx: 2, ty: 2, tw: 26, th: 18, kind: "boss", waves: [[bossId]], eliteChance: 0, cleared: false, reward: "boss" }];

  // centro e spawn do jogador (sul, longe do portal)
  const playerSpawn = b.spawn(15, 16);
  // boss spawna ao norte
  const bossSpawn = b.spawn(15, 6);
  const spawnPoints: Vec[] = [bossSpawn];

  if (bossId === "cerberus") {
    // arena com correntes e braseiros; manchas de fogo nas laterais
    b.hazardPatch(4, 3, 2, 2);
    b.hazardPatch(24, 3, 2, 2);
    b.hazardPatch(4, 16, 2, 2);
    b.hazardPatch(24, 16, 2, 2);
    [
      [3, 3],
      [26, 3],
      [3, 18],
      [26, 18],
      [10, 3],
      [19, 3],
    ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 24, { light: "#ff8a3d" }));
    for (let i = 0; i < 18; i++) b.addDecor(rng.int(3, 26), rng.int(3, 18), rng.pick(["chain", "skull", "rubble", "crack"]), rng.range(1, 1.6), rng.int(0, 9999));
  } else if (bossId === "minotaur") {
    // PILARES: investida do Minotauro contra pilar o atordoa
    const pillarPos: [number, number][] = [
      [8, 6],
      [21, 6],
      [8, 14],
      [21, 14],
      [14, 9],
      [15, 13],
    ];
    pillarPos.forEach(([x, y], i) => b.addSolid(x, y, 1, 1, "pillar", 48, { breakable: true, uid: 9000 + i }));
    [
      [3, 3],
      [26, 3],
      [3, 18],
      [26, 18],
    ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 24, { light: "#ffc46b" }));
    for (let i = 0; i < 16; i++) b.addDecor(rng.int(3, 26), rng.int(3, 18), rng.pick(["rubble", "mosaic", "column"]), rng.range(1, 1.5), rng.int(0, 9999));
  } else if (bossId === "medusa") {
    // pilares para proteger do olhar petrificante
    const pillarPos: [number, number][] = [
      [7, 7],
      [22, 7],
      [7, 14],
      [22, 14],
      [14, 5],
      [15, 16],
    ];
    pillarPos.forEach(([x, y]) => b.addSolid(x, y, 1, 1, "pillar", 46));
    b.hazardPatch(11, 10, 2, 2);
    b.hazardPatch(17, 10, 2, 2);
    [
      [3, 3],
      [26, 3],
      [3, 18],
      [26, 18],
    ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 24, { light: "#7dffb0" }));
    for (let i = 0; i < 20; i++) b.addDecor(rng.int(3, 26), rng.int(3, 18), rng.pick(["plant", "flower", "statue_p", "mushroom"]), rng.range(1, 1.6), rng.int(0, 9999));
  } else {
    // zeus: trono ao fundo + colunas douradas
    b.addSolid(13, 2, 4, 2, "throne", 56);
    const cols: [number, number][] = [
      [4, 4],
      [25, 4],
      [4, 15],
      [25, 15],
      [9, 3],
      [20, 3],
    ];
    cols.forEach(([x, y]) => b.addSolid(x, y, 1, 1, "pillar", 56));
    [
      [3, 2],
      [26, 2],
      [3, 19],
      [26, 19],
    ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 26, { light: "#ffe9a8" }));
    for (let i = 0; i < 22; i++) b.addDecor(rng.int(3, 26), rng.int(3, 19), rng.pick(["column_g", "statue_g", "rubble_m", "crack_g", "cloud"]), rng.range(1, 1.7), rng.int(0, 9999));
  }

  // Portal só aparece/ativa após derrotar o chefe (borda sul da arena)
  const next = Math.min(TOTAL_NODES - 1, node.index + 1);
  const portal = b.addInteractable("portal", 15, 19, 34, `Portal: ${nodeByIndex(next).name}`, `node:${next}`, false);

  return {
    nodeIndex: node.index,
    theme: node.theme,
    wTiles: b.w,
    hTiles: b.h,
    tile: TILE,
    tiles: b.tiles,
    variant: node.index + 100,
    rooms,
    solids: b.solids,
    doors: [],
    chests: [],
    interactables: b.interactables,
    traps: [],
    spawnPoints,
    playerSpawn,
    portal,
    decor: b.decor,
    name: node.name,
    ambient: node.theme,
    hazardElement: node.theme === "tartarus" ? "fire" : node.theme === "sanctuary" ? "poison" : "lightning",
  };
}

// ---------------- Santuário da Última Chama ----------------
export function buildSanctuary(seed: number): Level {
  const rng = new Rng(seed + 424242);
  const b = new GridBuilder(28, 20);
  b.room(2, 2, 24, 16); // x2..25 y2..17
  // Estátua de Prometeu (norte)
  b.addSolid(13, 3, 2, 2, "statue", 64, { light: "#ff9a3d" });
  b.addDecor(14, 4, "prometheus", 2.2, 1);
  // Altar de melhorias (oeste)
  b.addSolid(6, 9, 2, 1, "altar", 30, { light: "#f4d98b" });
  b.addInteractable("altar", 7, 10, 30, "Altar da Essência — melhorias permanentes", "altar", true);
  // Arsenal / seleção de armas (leste)
  b.addSolid(20, 9, 2, 1, "rack", 30);
  b.addInteractable("rack", 21, 10, 30, "Arsenal — escolher armas iniciais", "rack", true);
  // Manequim de treino (sul-oeste)
  b.addSolid(9, 14, 1, 1, "dummy", 34);
  b.addInteractable("dummy", 9, 14, 26, "Manequim de treino", "dummy", true);
  // Braseiros
  [
    [4, 4],
    [23, 4],
    [4, 15],
    [23, 15],
    [12, 8],
    [15, 8],
  ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 24, { light: "#ff9a3d" }));
  // Colunas do santuário
  [
    [2, 2],
    [25, 2],
    [2, 16],
    [25, 16],
  ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "pillar", 52));
  for (let i = 0; i < 18; i++) b.addDecor(rng.int(3, 24), rng.int(3, 16), rng.pick(["rubble", "mosaic", "candle", "banner"]), rng.range(0.9, 1.4), rng.int(0, 9999));
  // Portal da campanha (sul-central)
  const portal = b.addInteractable("portal", 14, 16, 34, "Iniciar a campanha: Prisões dos Condenados", "start", true);
  const playerSpawn = b.spawn(14, 12);
  const rooms: RoomDef[] = [{ id: "SANC", name: "Santuário da Última Chama", tx: 2, ty: 2, tw: 24, th: 16, kind: "safe", waves: [], eliteChance: 0, cleared: true, reward: "none" }];
  return {
    nodeIndex: -1,
    theme: "tartarus",
    wTiles: b.w,
    hTiles: b.h,
    tile: TILE,
    tiles: b.tiles,
    variant: 777,
    rooms,
    solids: b.solids,
    doors: [],
    chests: [],
    interactables: b.interactables,
    traps: [],
    spawnPoints: [],
    playerSpawn,
    portal,
    decor: b.decor,
    name: "Santuário da Última Chama",
    ambient: "sanctuary",
    hazardElement: "physical",
  };
}

export function buildLevelForNode(node: NodeDef, seed: number): Level {
  if (node.kind === "shop") return buildShop(node, seed);
  if (node.kind === "boss") return buildBossArena(node, seed);
  return buildPhase(node, seed);
}
