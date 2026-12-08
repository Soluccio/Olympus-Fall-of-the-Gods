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

// ---------------- Fases normais ----------------
export function buildPhase(node: NodeDef, seed: number): Level {
  const rng = new Rng(seed + node.index * 7919);
  const b = new GridBuilder(72, 24);
  const theme = node.theme;

  // Salas
  b.room(2, 5, 18, 14); // A: x2..19 y5..18
  b.room(25, 4, 21, 16); // B: x25..45 y4..19
  b.room(52, 5, 18, 14); // C: x52..69 y5..18
  // Alcova de tesouro acima da sala B
  b.room(32, 1, 7, 3); // x32..38 y1..3
  b.corridorV(35, 3, 5, 2); // liga alcova à sala B (x35..36)
  // Corredores
  b.corridorH(19, 26, 11, 3); // liga A a B (y10..12)
  b.corridorH(45, 53, 11, 3); // liga B a C

  // Portões de combate (nos gargalos)
  b.addDoor(19, 10, 2, 3, false);
  b.addDoor(45, 10, 2, 3, false);

  const waves = wavesFor(node.index, rng);
  const rooms: RoomDef[] = [
    { id: "A", name: "Entrada", tx: 2, ty: 5, tw: 18, th: 14, kind: "entry", waves: waves[0], eliteChance: 0, cleared: false, reward: "none" },
    { id: "B", name: "Câmara de Combate", tx: 25, ty: 4, tw: 21, th: 16, kind: "combat", waves: waves[1], eliteChance: 0.25, cleared: false, reward: "blessing" },
    { id: "T", name: "Alcova do Tesouro", tx: 32, ty: 1, tw: 7, th: 3, kind: "treasure", waves: [], eliteChance: 0, cleared: true, reward: "chest" },
    { id: "C", name: "Salão Final", tx: 52, ty: 5, tw: 18, th: 14, kind: "combat", waves: waves[2], eliteChance: 0.15, cleared: false, reward: "portal" },
  ];

  // Spawns de inimigos (lado direito de cada sala, longe da entrada)
  const spawnPoints: Vec[] = [];
  const roomSpawns: Record<string, Vec[]> = { A: [], B: [], C: [] };
  waves.forEach((roomGroups, ri) => {
    const key = ["A", "B", "C"][ri];
    const group = roomGroups[0] || [];
    group.forEach((_, i) => {
      const base = [
        { x: 15.5, y: 8 + (i % 3) * 3.2 },
        { x: 40.5, y: 7 + (i % 4) * 3.4 },
        { x: 64.5, y: 8 + (i % 3) * 3.2 },
      ][ri];
      const v = b.spawn(base.x + rng.range(-1.2, 1.2), base.y + rng.range(-1, 1));
      spawnPoints.push(v);
      roomSpawns[key].push(v);
    });
  });

  // Jogador entra na sala A (lado esquerdo)
  const playerSpawn = b.spawn(4, 12);

  // Pilares / cobertura por tema
  if (theme === "tartarus") {
    b.addSolid(8, 8, 1, 1, "pillar", 40);
    b.addSolid(8, 15, 1, 1, "pillar", 40);
    b.addSolid(30, 7, 1, 1, "block", 26);
    b.addSolid(40, 15, 1, 1, "block", 26);
    b.addSolid(57, 8, 1, 1, "pillar", 40);
    b.addSolid(64, 15, 1, 1, "pillar", 40);
    // lava perigosa (manchas)
    b.hazardPatch(12, 17, 3, 1);
    b.hazardPatch(34, 18, 4, 1);
    b.hazardPatch(58, 17, 3, 1);
    b.hazardPatch(66, 6, 2, 2);
    // braseiros
    [
      [3, 6],
      [17, 6],
      [27, 5],
      [43, 5],
      [54, 6],
      [68, 6],
    ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 22, { light: "#ff8a3d" }));
    // decor
    for (let i = 0; i < 26; i++) b.addDecor(rng.int(2, 69), rng.int(5, 18), rng.pick(["rubble", "skull", "chain", "crack"]), rng.range(0.8, 1.4), rng.int(0, 9999));
  } else if (theme === "crete") {
    b.addSolid(7, 8, 1, 1, "pillar", 44);
    b.addSolid(7, 15, 1, 1, "pillar", 44);
    b.addSolid(30, 6, 1, 1, "pillar", 44);
    b.addSolid(40, 6, 1, 1, "pillar", 44);
    b.addSolid(30, 16, 1, 1, "pillar", 44);
    b.addSolid(40, 16, 1, 1, "pillar", 44);
    b.addSolid(57, 8, 1, 1, "pillar", 44);
    b.addSolid(64, 15, 1, 1, "pillar", 44);
    // armadilhas de espinhos no salão final
    b.addTrap(58 * 32, 10 * 32, 3 * 32, 1 * 32, "spikes", 2.6, 0);
    b.addTrap(63 * 32, 13 * 32, 3 * 32, 1 * 32, "spikes", 2.6, 1.3);
    [
      [3, 6],
      [17, 17],
      [27, 17],
      [43, 17],
      [54, 6],
      [68, 17],
    ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 22, { light: "#ffc46b" }));
    for (let i = 0; i < 24; i++) b.addDecor(rng.int(2, 69), rng.int(4, 19), rng.pick(["rubble", "column", "statue", "mosaic"]), rng.range(0.8, 1.3), rng.int(0, 9999));
  } else if (theme === "sanctuary") {
    b.addSolid(7, 8, 1, 1, "pillar", 42);
    b.addSolid(7, 15, 1, 1, "pillar", 42);
    b.addSolid(31, 7, 1, 1, "pillar", 42);
    b.addSolid(40, 16, 1, 1, "pillar", 42);
    b.addSolid(57, 8, 1, 1, "pillar", 42);
    b.addSolid(64, 15, 1, 1, "pillar", 42);
    // lagoas venenosas
    b.hazardPatch(12, 17, 3, 1);
    b.hazardPatch(27, 18, 3, 1);
    b.hazardPatch(42, 5, 2, 2);
    b.hazardPatch(58, 17, 3, 1);
    b.addTrap(60 * 32, 7 * 32, 2 * 32, 1 * 32, "firevent", 3.0, 0.6);
    [
      [3, 6],
      [17, 6],
      [27, 5],
      [43, 17],
      [54, 6],
      [68, 6],
    ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 22, { light: "#7dffb0" }));
    for (let i = 0; i < 28; i++) b.addDecor(rng.int(2, 69), rng.int(4, 19), rng.pick(["plant", "flower", "statue_p", "mushroom", "rubble"]), rng.range(0.8, 1.5), rng.int(0, 9999));
  } else {
    // olympus
    b.addSolid(7, 8, 1, 1, "pillar", 52);
    b.addSolid(7, 15, 1, 1, "pillar", 52);
    b.addSolid(30, 6, 1, 1, "pillar", 52);
    b.addSolid(40, 17, 1, 1, "pillar", 52);
    b.addSolid(57, 8, 1, 1, "pillar", 52);
    b.addSolid(64, 15, 1, 1, "pillar", 52);
    b.addTrap(33 * 32, 10 * 32, 2 * 32, 1 * 32, "lightning", 2.4, 0.2);
    b.addTrap(60 * 32, 12 * 32, 3 * 32, 1 * 32, "lightning", 2.4, 1.4);
    [
      [3, 6],
      [17, 6],
      [27, 5],
      [43, 5],
      [54, 6],
      [68, 6],
    ].forEach(([x, y]) => b.addSolid(x, y, 1, 1, "brazier", 24, { light: "#ffe9a8" }));
    for (let i = 0; i < 26; i++) b.addDecor(rng.int(2, 69), rng.int(4, 19), rng.pick(["column_g", "statue_g", "rubble_m", "cloud", "crack_g"]), rng.range(0.8, 1.4), rng.int(0, 9999));
  }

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
