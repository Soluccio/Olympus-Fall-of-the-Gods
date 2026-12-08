// ============================================================
// OLYMPUS — Gameplay: estado de run, combate, dano, status,
// recompensas, lojas, baús, progressão permanente e snapshot UI.
// ============================================================
import {
  BLESSINGS,
  BLESSING_POOL,
  BOSSES,
  DIVINES,
  ENEMIES,
  PERM_UPGRADE_DEFS,
  RELICS,
  RELIC_POOL,
  Rng,
  WEAPONS,
  WEAPON_ORDER,
  clamp,
  nodeByIndex,
} from "./data";
import { buildSanctuary } from "./world";
import type { Game, RunRuntime } from "./engine";
import type {
  Chest,
  Enemy,
  Player,
  Rarity,
  RewardChoice,
  ShopItem,
  UISnapshot,
} from "./types";

const DEG = Math.PI / 180;

export function angDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function maxPotions(g: Game): number {
  return 3 + g.save.perm.pots;
}

function blRank(g: Game, id: string): number {
  return g.run?.blessings.find((b) => b[0] === id)?.[1] || 0;
}
function hasRelic(g: Game, id: string): boolean {
  return !!g.run?.relics.includes(id);
}

// ---------------- Criação de entidades ----------------
export function makePlayer(g: Game, x: number, y: number): Player {
  const p: Player = {
    x, y, vx: 0, vy: 0, r: 13, hp: 100, maxHp: 100, facing: -Math.PI / 2,
    moveAngle: 0, moving: false, walkT: 0, aimX: x, aimY: y - 100,
    dodgeT: 0, dodgeDur: 0.2, dodgeCd: 0, dodgeCdMax: 0.75, dodgeDirX: 0, dodgeDirY: 1,
    iframes: 0, hitFlash: 0, hurtT: 0, dead: false, deadT: 0,
    attackAnim: 0, attackAnimKind: "slash", combo: 0, comboResetT: 0,
    blockT: 0, blockCd: 0, shield: 0, shieldCd: 0, potionT: 0, invulnT: 0,
    bloodStacks: 0, bloodT: 0, phoenixUsed: false,
    stats: {
      maxHp: 100, damageMult: 1, attackSpeed: 1, critChance: 0.1, critMult: 1.5,
      armor: 0, speed: 232, cooldownReduction: 0, healMult: 1, dodgeCdMult: 1,
      knockMult: 1, resist: { physical: 0, fire: 0, poison: 0, lightning: 0, ice: 0, water: 0, shadow: 0 },
      lifestealOnShadow: 0,
    },
  };
  g.player = p;
  recalcStats(g);
  return p;
}

export function recalcStats(g: Game): void {
  const p = g.player;
  const s = g.save;
  const st = p.stats;
  st.maxHp =
    100 +
    s.perm.vitality * 15 +
    blRank(g, "af_vital") * 25 +
    (hasRelic(g, "titan_heart") ? 20 : 0) +
    (hasRelic(g, "minotaur_horn") ? 15 : 0) +
    (g.run?.bonusMaxHp || 0);
  st.damageMult = 1 + s.perm.might * 0.06 + blRank(g, "h_forge") * 0.08;
  st.attackSpeed = 1 + blRank(g, "he_hands") * 0.08;
  st.critChance = 0.1 + s.perm.crit * 0.03 + blRank(g, "z_wrath") * 0.06;
  st.critMult = 1.5 + (hasRelic(g, "celestial_shard") ? 0.25 : 0);
  st.armor = hasRelic(g, "medusa_scale") ? 10 : 0;
  st.speed = 232 * (1 + blRank(g, "he_steps") * 0.08 + (hasRelic(g, "hermes_sandals") ? 0.12 : 0));
  st.cooldownReduction = 0;
  st.healMult = 1 + blRank(g, "af_touch") * 0.35;
  st.dodgeCdMult = 1 - blRank(g, "he_flee") * 0.12;
  st.knockMult = 1 + blRank(g, "p_tide") * 0.25 + (hasRelic(g, "minotaur_horn") ? 0.08 : 0);
  st.resist = {
    physical: 0,
    fire: 0,
    poison: hasRelic(g, "medusa_scale") ? 0.25 : 0,
    lightning: 0,
    ice: 0,
    water: 0,
    shadow: 0,
  };
  p.maxHp = st.maxHp;
  if (p.hp > p.maxHp) p.hp = p.maxHp;
}

function newRunRuntime(g: Game, node: number): RunRuntime {
  return {
    seed: g.runSeed,
    node,
    hp: 100,
    bonusMaxHp: 0,
    gold: 30 + g.save.perm.gold * 15,
    potions: 1,
    weapons: [g.save.loadout[0] || "sword_exile", g.save.loadout[1] || "sword_exile"],
    weaponLv: {},
    active: 0,
    blessings: [],
    relics: [],
    divine: "prometheus_flame",
    time: 0,
    kills: 0,
    damage: 0,
    bosses: [],
    potionsUsed: 0,
  };
}

// ---------------- Fluxo de cenas / run ----------------
export function enterSanctuary(g: Game, freshMeta: boolean): void {
  g.scene = "sanctuary";
  g.overlay = null;
  g.nodeIndex = -1;
  g.runSeed = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 1e9)) >>> 0;
  g.rng = new Rng(g.runSeed);
  g.level = buildSanctuary(g.runSeed);
  const p = makePlayer(g, g.level.playerSpawn.x, g.level.playerSpawn.y);
  g.run = newRunRuntime(g, -1);
  g.run.hp = p.maxHp;
  p.hp = p.maxHp;
  g.enemies = [];
  g.projectiles = [];
  g.zones = [];
  g.telegraphs = [];
  g.particles = [];
  g.texts = [];
  g.pickups = [];
  g.fields = [];
  g.timers = [];
  g.bossIntro = null;
  g.bossBanner = null;
  g.rewardChoices = null;
  g.shopItems = null;
  g.deathStats = null;
  g.victoryStats = null;
  g.cam.x = p.x - g.cssW / 2;
  g.cam.y = p.y - g.cssH / 2;
  g.audio.setMode("sanctuary");
  if (freshMeta) g.addToast("Santuário da Última Chama", "Prepare-se no altar, arsenal e manequim. O portal inicia a campanha.", "#f4d98b");
  g.emit();
}

export function startFreshRun(g: Game): void {
  g.audio.sfx("portal");
  g.runSeed = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 1e9)) >>> 0;
  g.rng = new Rng(g.runSeed);
  g.run = newRunRuntime(g, 0);
  g.runTime = 0;
  g.runEssence = 0;
  (g as unknown as { wrt: unknown }).wrt = {};
  (g as unknown as { divineCd: number }).divineCd = 0;
  g.storyShown = false;
  g.travelToNode(0);
}

export function continueFromSave(g: Game): void {
  const snap = g.save.run;
  if (!snap) {
    enterSanctuary(g, true);
    return;
  }
  g.runSeed = snap.seed;
  g.rng = new Rng(snap.seed);
  g.run = {
    seed: snap.seed,
    node: snap.node,
    hp: snap.hp,
    bonusMaxHp: snap.maxHpBonus || 0,
    gold: snap.gold,
    potions: snap.potions,
    weapons: snap.weapons.length >= 2 ? snap.weapons.slice(0, 2) : ["sword_exile", "sword_exile"],
    weaponLv: { ...(snap.weaponLv || {}) },
    active: snap.active ? 1 : 0,
    blessings: (snap.blessings || []).map((b) => [b[0], b[1]] as [string, number]),
    relics: [...(snap.relics || [])],
    divine: snap.divine || "prometheus_flame",
    time: snap.time || 0,
    kills: snap.kills || 0,
    damage: snap.damageDealt || 0,
    bosses: [...(snap.bosses || [])],
    potionsUsed: snap.potionsUsed || 0,
  };
  g.runTime = snap.time || 0;
  g.runEssence = (snap as unknown as { essenceEarned?: number }).essenceEarned || 0;
  (g as unknown as { wrt: unknown }).wrt = {};
  (g as unknown as { divineCd: number }).divineCd = 0;
  g.storyShown = true;
  g.travelToNode(snap.node);
}

export function onNodeEntered(g: Game, idx: number): void {
  const node = nodeByIndex(idx);
  g.scene = "node";
  g.nodeIndex = idx;
  // limpa entidades da cena anterior
  g.enemies = [];
  g.projectiles = [];
  g.zones = [];
  g.telegraphs = [];
  g.particles = [];
  g.texts = [];
  g.pickups = [];
  g.fields = [];
  g.timers = [];
  g.bossIntro = null;
  g.bossBanner = null;
  g.rewardChoices = null;

  const spawn = g.level?.playerSpawn || { x: 200, y: 400 };
  const p = makePlayer(g, spawn.x, spawn.y);
  recalcStats(g);
  if (g.run) {
    p.hp = clamp(g.run.hp, 1, p.maxHp);
    g.run.node = idx;
  }

  if (node.kind === "boss" && node.boss) {
    const def = BOSSES[node.boss];
    const bs = g.level?.spawnPoints[0] || { x: p.x, y: 200 };
    spawnBoss(g, node.boss, bs.x, bs.y);
    g.bossIntro = { def, t: 2.8 };
    g.bossBanner = { name: def.name, title: def.title, t: 2.8, max: 2.8 };
    g.audio.sfx("boss_roar");
    g.audio.setMode("boss");
  } else if (node.kind === "shop") {
    g.audio.setMode("shop");
    g.addToast(node.name, "Ambiente seguro. Fale com Caronte.", "#ffd98a");
  } else {
    g.audio.setMode("explore");
    g.addToast(node.name, node.subtitle, "#f4d98b");
  }

  // Diálogo narrativo de abertura
  if (idx === 0 && !g.storyShown) {
    g.storyShown = true;
    g.dialog = {
      speaker: "A Chama de Prometeu",
      title: "Olimpo: A Queda dos Deuses",
      body:
        "Séculos atrás, Zeus partiu o equilíbrio entre vivos e mortos e o fogo divino corrompeu os deuses. " +
        "Você é Asterion, o último campeão da chama não corrompida. Escape do Tártaro, atravesse as quatro regiões " +
        "e enfrente Zeus no Olimpo. Cada morte o reconstruirá no Santuário. Que a última chama o guie.",
    };
    g.setOverlay("dialog");
  }

  saveCheckpoint(g);
  g.emit();
}

export function saveCheckpoint(g: Game): void {
  if (!g.run || g.nodeIndex < 0 || !g.level) return;
  g.run.hp = Math.round(g.player.hp);
  g.run.time = g.runTime;
  g.run.damage = Math.round(g.run.damage);
  const snap = {
    version: 1,
    node: g.run.node,
    seed: g.run.seed,
    hp: Math.max(1, g.run.hp),
    maxHpBonus: g.run.bonusMaxHp,
    gold: g.run.gold,
    potions: g.run.potions,
    weapons: g.run.weapons,
    weaponLv: g.run.weaponLv,
    active: g.run.active,
    blessings: g.run.blessings,
    relics: g.run.relics,
    divine: g.run.divine,
    time: g.run.time,
    kills: g.run.kills,
    damageDealt: g.run.damage,
    bosses: g.run.bosses,
    potionsUsed: g.run.potionsUsed,
    essenceEarned: g.runEssence,
  };
  g.save.run = snap as unknown as typeof g.save.run;
  g.persist();
}

// ---------------- FX helpers ----------------
export function addText(g: Game, x: number, y: number, text: string, color: string, size = 15, crit = false): void {
  g.texts.push({ x: x + (Math.random() * 10 - 5), y, vy: -52, life: crit ? 0.9 : 0.7, maxLife: crit ? 0.9 : 0.7, text, color, size: crit ? 26 : size, crit });
  if (g.texts.length > 46) g.texts.shift();
}

export function burst(g: Game, x: number, y: number, color: string, n = 8, speed = 150, kind: import("./types").Particle["kind"] = "spark"): void {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.3 + Math.random() * 0.9);
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0.35 + Math.random() * 0.35, maxLife: 0.7, size: 2 + Math.random() * 3,
      color, kind, grav: kind === "smoke" ? -30 : 220, rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 10,
    });
  }
  if (g.particles.length > 420) g.particles.splice(0, g.particles.length - 420);
}

export function ringFx(g: Game, x: number, y: number, color: string, size = 60): void {
  g.particles.push({ x, y, vx: 0, vy: 0, life: 0.4, maxLife: 0.4, size, color, kind: "ring", grav: 0, rot: 0, vrot: 0 });
}

export function lightningFx(g: Game, x: number, y: number): void {
  g.particles.push({ x, y: y - 260, vx: 0, vy: 0, life: 0.22, maxLife: 0.22, size: 260, color: "#bfeaff", kind: "bolt", grav: 0, rot: 0, vrot: 0 });
  burst(g, x, y, "#e8f8ff", 12, 220);
  burst(g, x, y, "#7fb2ff", 8, 140, "glow");
  g.audio.sfx("lightning");
  g.addShake(5, 0.18);
}

export function healPlayer(g: Game, amount: number): void {
  const p = g.player;
  if (p.dead) return;
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + amount);
  const gained = Math.round(p.hp - before);
  if (gained > 0) {
    addText(g, p.x, p.y - 34, `+${gained}`, "#7dff9b", 16);
    burst(g, p.x, p.y - 10, "#7dff9b", 8, 90, "glow");
  }
  if (g.run) g.run.hp = p.hp;
}

// ---------------- Spawn de inimigos / chefes ----------------
const ELITE_MOD: Record<string, { hp: number; dmg: number; scale: number; tint: string; label: string }> = {
  explosive: { hp: 1.15, dmg: 1.1, scale: 1.12, tint: "#ff7a2f", label: "Explosivo" },
  swift: { hp: 0.9, dmg: 1.0, scale: 1.05, tint: "#7fd8ff", label: "Veloz" },
  armored: { hp: 1.85, dmg: 1.1, scale: 1.18, tint: "#c9c2aa", label: "Blindado" },
  vampiric: { hp: 1.25, dmg: 1.15, scale: 1.1, tint: "#e04060", label: "Vampírico" },
  elemental: { hp: 1.3, dmg: 1.35, scale: 1.12, tint: "#c77dff", label: "Elemental" },
};

export function spawnEnemy(g: Game, defId: string, x: number, y: number, elite: Enemy["elite"] = ""): Enemy {
  const def = ENEMIES[defId];
  const mod = elite ? ELITE_MOD[elite] : null;
  const e: Enemy = {
    uid: g.uid(), defId, elite,
    x, y, vx: 0, vy: 0, kbx: 0, kby: 0,
    r: def.radius * (mod?.scale || 1),
    hp: Math.round(def.hp * (mod?.hp || 1)),
    maxHp: Math.round(def.hp * (mod?.hp || 1)),
    damage: Math.round(def.damage * (mod?.dmg || 1)),
    speed: def.speed * (elite === "swift" ? 1.4 : 1),
    facing: Math.PI,
    state: "idle", stateT: 0, attackCd: 0.6 + Math.random() * 0.8, windup: def.windup,
    animT: Math.random() * 2, hitFlash: 0, dead: false, deathT: 0,
    stunT: 0, isBoss: false,
    homeX: x, homeY: y, wanderA: Math.random() * Math.PI * 2,
    status: { burnT: 0, burnStacks: 0, burnTick: 0, poisonT: 0, poisonStacks: 0, poisonTick: 0, slowT: 0, slowFactor: 1, freeze: 0, wetT: 0, weakT: 0, markT: 0, shockT: 0 },
    tint: mod?.tint, scale: mod?.scale || 1,
    name: elite ? `${def.name} ${mod?.label}` : def.name,
  };
  g.enemies.push(e);
  return e;
}

export function spawnBoss(g: Game, bossId: string, x: number, y: number): Enemy {
  const def = BOSSES[bossId];
  const e: Enemy = {
    uid: g.uid(), defId: bossId, elite: "",
    x, y, vx: 0, vy: 0, kbx: 0, kby: 0, r: def.radius,
    hp: def.hp, maxHp: def.hp, damage: def.damage, speed: 70,
    facing: Math.PI / 2, state: "idle", stateT: 1.2, attackCd: 1.6, windup: 0.7,
    animT: 0, hitFlash: 0, dead: false, deathT: 0, stunT: 0,
    isBoss: true, bossId, phase: 1, attackName: "", castT: 0, castDur: 0,
    castData: {}, nextAttackAt: 1.6, patternStep: 0,
    homeX: x, homeY: y,
    status: { burnT: 0, burnStacks: 0, burnTick: 0, poisonT: 0, poisonStacks: 0, poisonTick: 0, slowT: 0, slowFactor: 1, freeze: 0, wetT: 0, weakT: 0, markT: 0, shockT: 0 },
    scale: 1, name: def.name, bossDef: def,
  };
  g.enemies.push(e);
  return e;
}

export function spawnCoinBurst(g: Game, x: number, y: number, total: number): void {
  const n = clamp(Math.round(total / 4), 1, 4);
  const each = Math.max(1, Math.round(total / n));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    g.pickups.push({
      uid: g.uid(), kind: "coin", x, y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90 - 60,
      amount: each, refId: "", t: 0, magnet: false,
    });
  }
}

// ---------------- Status elementais ----------------
export function applyEnemyStatus(g: Game, e: Enemy, kind: string, power = 1): void {
  const s = e.status;
  const bl = (id: string) => blRank(g, id);
  switch (kind) {
    case "burn":
      s.burnStacks = Math.min(8, s.burnStacks + power);
      s.burnT = Math.max(s.burnT, 3 + bl("h_ashes") * 1.5);
      break;
    case "poison":
      s.poisonStacks = Math.min(10, s.poisonStacks + power);
      s.poisonT = Math.max(s.poisonT, 4);
      break;
    case "slow":
      s.slowT = Math.max(s.slowT, 2 + bl("d_winter"));
      s.slowFactor = Math.min(s.slowFactor || 1, 0.55 - bl("d_winter") * 0.1);
      break;
    case "freeze":
      if (e.isBoss) {
        s.slowT = Math.max(s.slowT, 1.6);
        s.slowFactor = 0.55;
      } else {
        s.freeze += power;
        if (s.freeze >= 3) {
          s.freeze = 2.1;
          burst(g, e.x, e.y, "#bfeeff", 12, 160, "shard");
          g.audio.sfx("ice");
        }
      }
      break;
    case "wet":
      s.wetT = Math.max(s.wetT, 4 + bl("p_deep") * 2);
      break;
    case "weak":
      s.weakT = Math.max(s.weakT, 3);
      break;
    case "mark":
      s.markT = Math.max(s.markT, 4);
      break;
    default:
      break;
  }
}

// ---------------- Dano em inimigos (pipeline central) ----------------
export interface DmgOpts {
  element?: import("./types").ElementId;
  crit?: boolean;
  knock?: number;
  angle?: number;
  source?: string;
  status?: string;
  statusPower?: number;
  noProc?: boolean;
  melee?: boolean;
}

export function damageEnemy(g: Game, e: Enemy, raw: number, opts: DmgOpts = {}): void {
  if (e.dead) return;
  const p = g.player;
  const run = g.run;
  const bl = (id: string) => blRank(g, id);
  let dmg = raw;
  const element = opts.element || "physical";

  // multiplicadores do jogador
  dmg *= p.stats.damageMult;
  if (opts.melee) dmg *= 1 + bl("ar_wrath") * 0.1;
  if (bl("hd_pact") && p.hp / p.maxHp < 0.35) dmg *= 1.25;
  if (hasRelic(g, "depths_crown") && p.hp / p.maxHp < 0.4) dmg *= 1.25;
  if (e.isBoss || e.elite) dmg *= 1 + bl("ap_light") * 0.12;
  if (e.status.markT > 0) dmg *= 1 + 0.08 * bl("hd_mark");
  if (e.status.slowT > 0 || e.status.freeze > 0) dmg *= 1 + 0.18 * bl("d_cold");
  if (hasRelic(g, "executioner") && e.hp / e.maxHp < 0.3) dmg *= 1.25;
  if (bl("ar_blood") && p.bloodStacks > 0) dmg *= 1 + 0.05 * bl("ar_blood") * p.bloodStacks;
  if (e.status.wetT > 0 && (element === "lightning" || element === "ice")) dmg *= 1 + 0.1 * bl("p_deep");
  if (e.elite === "armored") dmg = Math.max(1, dmg - 8);

  dmg = Math.round(dmg);
  e.hp -= dmg;
  e.hitFlash = 0.12;
  if (run) run.damage += dmg;

  if (opts.knock && opts.angle !== undefined) {
    const k = opts.knock * p.stats.knockMult;
    e.kbx += Math.cos(opts.angle) * k;
    e.kby += Math.sin(opts.angle) * k;
  }

  addText(g, e.x, e.y - e.r - 8, String(dmg), opts.crit ? "#ffd23d" : "#ffffff", opts.crit ? 24 : 15, opts.crit);
  const col = element === "fire" ? "#ff8a3d" : element === "poison" ? "#7dff9b" : element === "lightning" ? "#9ad8ff" : element === "ice" ? "#bfeeff" : element === "shadow" ? "#c77dff" : "#ffe9c4";
  burst(g, e.x, e.y - e.r * 0.5, col, opts.crit ? 12 : 6, opts.crit ? 230 : 150);
  g.hitstop = Math.max(g.hitstop, opts.crit ? 0.055 : 0.02);
  g.addShake(opts.crit ? 3.5 : 1.4, opts.crit ? 0.14 : 0.08);
  g.audio.sfx(opts.crit ? "crit" : "hit");

  // roubo de vida do Cetro
  if (opts.source === "scepter_underworld") healPlayer(g, Math.min(7, dmg * 0.2));

  // Encanto (Afrodite)
  if (bl("af_charm") && Math.random() < 0.25) applyEnemyStatus(g, e, "weak");
  // Marca do Submundo
  if (bl("hd_mark")) applyEnemyStatus(g, e, "mark");
  // status do ataque
  if (opts.status) applyEnemyStatus(g, e, opts.status, opts.statusPower || 1);

  // Descarga Divina (crítico)
  if (opts.crit && !opts.noProc && bl("z_discharge")) {
    const rank = bl("z_discharge");
    const d = raw * (0.35 + 0.2 * rank);
    g.timers.push({
      t: 0.09,
      fn: () => {
        if (e.dead) return;
        lightningFx(g, e.x, e.y - 10);
        damageEnemy(g, e, d, { element: "lightning", noProc: true, source: "z_discharge" });
        if (bl("z_chain")) chainLightning(g, e, d * 0.5, bl("z_chain"));
      },
    });
  }

  if (e.hp <= 0) killEnemy(g, e);
}

export function chainLightning(g: Game, from: Enemy, dmg: number, jumps: number): void {
  let src = from;
  const hit = new Set<number>([from.uid]);
  for (let i = 0; i < jumps; i++) {
    let best: Enemy | null = null;
    let bd = 190 * 190;
    for (const o of g.enemies) {
      if (o.dead || hit.has(o.uid)) continue;
      const dd = (o.x - src.x) ** 2 + (o.y - src.y) ** 2;
      if (dd < bd) {
        bd = dd;
        best = o;
      }
    }
    if (!best) break;
    hit.add(best.uid);
    const tgt = best;
    lightningFx(g, tgt.x, tgt.y - 10);
    damageEnemy(g, tgt, dmg, { element: "lightning", noProc: true, source: "z_chain" });
    src = tgt;
  }
}

export function fireExplosion(g: Game, x: number, y: number, radius: number, dmg: number, element: import("./types").ElementId): void {
  ringFx(g, x, y, element === "fire" ? "#ff8a3d" : "#c77dff", radius);
  burst(g, x, y, element === "fire" ? "#ff7a2f" : "#c77dff", 22, 280);
  g.addShake(6, 0.25);
  g.audio.sfx("slam");
  for (const e of g.enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < radius + e.r) {
      const a = Math.atan2(e.y - y, e.x - x);
      damageEnemy(g, e, dmg * (1 - (d / (radius + e.r)) * 0.5), { element, knock: 260, angle: a, source: "explosion" });
    }
  }
}

export function killEnemy(g: Game, e: Enemy): void {
  if (e.dead) return;
  e.dead = true;
  e.deathT = 0.55;
  e.state = "dead";
  e.vx = 0;
  e.vy = 0;
  if (g.run) g.run.kills++;
  g.save.stats.kills++;

  if (!e.isBoss) {
    const def = ENEMIES[e.defId];
    if (def) {
      const amount = Math.round(g.rng.range(def.coinMin, def.coinMax)) * (e.elite ? 3 : 1);
      spawnCoinBurst(g, e.x, e.y, amount);
    }
    if (e.elite === "explosive") {
      g.timers.push({ t: 0.12, fn: () => fireExplosion(g, e.x, e.y, 95, 30, "fire") });
    }
    if (blRank(g, "h_explode") && e.status.burnT > 0) {
      g.timers.push({ t: 0.08, fn: () => fireExplosion(g, e.x, e.y, 78, 42, "fire") });
    }
    if (blRank(g, "hd_soul")) healPlayer(g, 2 + blRank(g, "hd_soul"));
    if (blRank(g, "ar_blood")) {
      const p = g.player;
      p.bloodStacks = Math.min(4 + blRank(g, "ar_blood"), p.bloodStacks + 1);
      p.bloodT = 6;
    }
    burst(g, e.x, e.y - e.r * 0.4, "#c93040", 14, 200);
  } else {
    onBossDefeated(g, e);
  }
}

function onBossDefeated(g: Game, e: Enemy): void {
  const id = e.bossId!;
  if (g.run?.bosses.includes(id)) return;
  g.run?.bosses.push(id);
  const essenceReward: Record<string, number> = { cerberus: 60, minotaur: 90, medusa: 130, zeus: 300 };
  const ess = essenceReward[id] || 50;
  g.save.essence += ess;
  g.runEssence += ess;
  g.save.stats.deaths = g.save.stats.deaths; // noop
  if (g.run) {
    g.save.best.bosses = Math.max(g.save.best.bosses, g.run.bosses.length);
    g.save.best.time = Math.max(g.save.best.time, Math.round(g.runTime));
    g.save.best.chapter = Math.max(g.save.best.chapter, BOSSES[id].chapter);
  }
  g.persist();

  // encerra ataques e projéteis perigosos
  g.telegraphs = [];
  g.projectiles = g.projectiles.filter((pr) => pr.team === "player");
  g.bossIntro = null;
  g.bossBanner = null;

  ringFx(g, e.x, e.y, "#ffd23d", 160);
  burst(g, e.x, e.y - 40, "#ffd23d", 40, 340);
  burst(g, e.x, e.y - 40, "#ff8a3d", 30, 260);
  g.addShake(12, 0.6);
  g.audio.sfx("victory");

  if (g.level?.portal) g.level.portal.enabled = true;
  for (const it of g.level?.interactables || []) if (it.kind === "portal") it.enabled = true;

  if (id !== "zeus") {
    healPlayer(g, g.player.maxHp * 0.25);
    g.addToast(`${BOSSES[id].name} derrotado!`, "25% da vida restaurada. Escolha uma bênção.", "#7dff9b");
    g.timers.push({
      t: 1.5,
      fn: () => openBlessingReward(g, `Recompensa: ${BOSSES[id].name}`, () => undefined),
    });
    saveCheckpoint(g);
  } else {
    g.addToast("ZEUS FOI DESTROÇADO!", "O Olimpo volta a ser livre... por ora.", "#ffd23d");
    g.timers.push({ t: 2.6, fn: () => finishVictory(g) });
  }
  g.emit();
}

function finishVictory(g: Game): void {
  if (!g.run) return;
  g.save.stats.victories++;
  g.save.best.chapter = 3;
  g.save.best.bosses = 4;
  g.save.best.time = Math.max(g.save.best.time, Math.round(g.runTime));
  g.save.run = null;
  g.persist();
  g.victoryStats = {
    time: g.runTime,
    kills: g.run.kills,
    damage: Math.round(g.run.damage),
    bosses: [...g.run.bosses],
    blessings: g.run.blessings.map((b) => [b[0], b[1]] as [string, number]),
    relics: [...g.run.relics],
    weapons: [...g.run.weapons],
    essence: g.runEssence,
  };
  g.audio.setMode("victory");
  g.setOverlay("victory");
}

export function handlePlayerDeath(g: Game): void {
  const p = g.player;
  if (p.phoenixUsed === false && g.run?.relics.includes("phoenix_ashes")) {
    p.phoenixUsed = true;
    p.hp = Math.round(p.maxHp * 0.3);
    p.iframes = 1.4;
    p.invulnT = 1.4;
    ringFx(g, p.x, p.y, "#ff9a3d", 120);
    burst(g, p.x, p.y - 20, "#ff9a3d", 26, 260);
    g.audio.sfx("revive");
    g.addToast("Cinzas de Fênix!", "Você renasce com 30% da vida.", "#ff9a3d");
    return;
  }
  p.hp = 0;
  p.dead = true;
  p.deadT = 1.8;
  g.audio.sfx("death");
  g.audio.setMode("death");
  g.addShake(10, 0.6);
  g.timers.push({ t: 1.9, fn: () => showDeath(g) });
}

function showDeath(g: Game): void {
  const run = g.run;
  const node = run ? nodeByIndex(run.node) : null;
  g.deathStats = {
    region: node?.region || "Santuário da Última Chama",
    nodeName: node?.name || "Santuário",
    chapter: node?.chapter ?? -1,
    bosses: run ? [...run.bosses] : [],
    kills: run?.kills || 0,
    damage: Math.round(run?.damage || 0),
    time: g.runTime || run?.time || 0,
    gold: run?.gold || 0,
    essence: g.runEssence,
  };
  g.save.stats.deaths++;
  if (run) {
    g.save.best.chapter = Math.max(g.save.best.chapter, node?.chapter ?? 0);
    g.save.best.bosses = Math.max(g.save.best.bosses, run.bosses.length);
  }
  g.save.run = null;
  g.persist();
  g.setOverlay("death");
}

// ---------------- Dano no jogador ----------------
export interface PlayerDmgOpts {
  element?: import("./types").ElementId;
  angle?: number;
  source?: string;
}

export function damagePlayer(g: Game, raw: number, opts: PlayerDmgOpts = {}): void {
  const p = g.player;
  if (p.dead) return;
  if (p.iframes > 0 || p.invulnT > 0 || p.dodgeT > 0) return;

  // bloqueio frontal do Escudo de Atena
  if (p.blockT > 0 && opts.angle !== undefined) {
    const da = Math.abs(angDiff(opts.angle, p.facing));
    if (da < 1.15) {
      burst(g, p.x + Math.cos(p.facing) * 22, p.y - 14 + Math.sin(p.facing) * 22, "#ffe9a8", 10, 180);
      g.audio.sfx("hit");
      g.addShake(2, 0.1);
      return;
    }
  }

  let dmg = raw;
  dmg *= 1 - 0.08 * blRank(g, "a_aegis");
  dmg *= 1 - (p.stats.resist[opts.element || "physical"] || 0);
  dmg = Math.max(1, dmg - p.stats.armor);

  if (p.shield > 0) {
    const absorbed = Math.min(p.shield, dmg);
    p.shield -= absorbed;
    dmg -= absorbed;
    burst(g, p.x, p.y - 16, "#9ad8ff", 8, 140, "glow");
    if (dmg <= 0) {
      p.invulnT = 0.35;
      return;
    }
  }

  dmg = Math.round(dmg);
  p.hp -= dmg;
  p.invulnT = 0.6;
  p.hurtT = 0.32;
  p.hitFlash = 0.22;
  g.addShake(6, 0.22);
  g.hitstop = Math.max(g.hitstop, 0.05);
  g.audio.sfx("hurt");
  burst(g, p.x, p.y - 16, "#e0384c", 10, 170);
  addText(g, p.x, p.y - 40, `-${dmg}`, "#ff6a6a", 18);

  const ap = blRank(g, "a_protect");
  if (ap > 0 && p.shieldCd <= 0) {
    p.shield = 15 + 15 * ap;
    p.shieldCd = 12;
    ringFx(g, p.x, p.y - 14, "#ffe9a8", 56);
  }

  if (p.hp <= 0) handlePlayerDeath(g);
  if (g.run) g.run.hp = Math.max(0, p.hp);
}

// ---------------- Ações do jogador ----------------
interface WeaponRT {
  cd: number;
  sp: number;
  combo: number;
  ct: number;
}
function wrt(g: Game, slot: number): WeaponRT {
  const store = (g as unknown as { wrt?: Record<number, WeaponRT> }).wrt || ((g as unknown as { wrt: Record<number, WeaponRT> }).wrt = {});
  if (!store[slot]) store[slot] = { cd: 0, sp: 0, combo: 0, ct: 0 };
  return store[slot];
}
export function divineCdNow(g: Game): number {
  return (g as unknown as { divineCd?: number }).divineCd || 0;
}

export function swapWeapon(g: Game): void {
  if (!g.run || g.overlay !== null) return;
  g.run.active = g.run.active === 0 ? 1 : 0;
  g.audio.sfx("ui_click");
  g.player.attackAnim = 0;
  g.emit();
}

export function playerPotion(g: Game): void {
  const p = g.player;
  if (!g.run || p.dead || g.overlay !== null || g.transition?.active) return;
  if (p.potionT > 0) return;
  if (g.run.potions <= 0) {
    g.addToast("Sem poções!", "Encontre ou compre mais poções de cura.", "#ff8a8a");
    g.audio.sfx("denied");
    return;
  }
  if (p.hp >= p.maxHp) {
    g.addToast("Vida cheia", "Use a poção quando estiver ferido.", "#7dff9b");
    return;
  }
  g.run.potions--;
  g.run.potionsUsed++;
  p.potionT = 0.5;
  healPlayer(g, 35 * p.stats.healMult);
  burst(g, p.x, p.y - 14, "#e0384c", 14, 120, "glow");
  g.audio.sfx("potion");
  g.emit();
}

export function playerDodge(g: Game): void {
  const p = g.player;
  if (p.dead || g.overlay !== null || g.transition?.active) return;
  if (p.dodgeT > 0 || p.dodgeCd > 0) return;
  let dx = 0;
  let dy = 0;
  if (g.keys.has("KeyW") || g.keys.has("ArrowUp")) dy -= 1;
  if (g.keys.has("KeyS") || g.keys.has("ArrowDown")) dy += 1;
  if (g.keys.has("KeyA") || g.keys.has("ArrowLeft")) dx -= 1;
  if (g.keys.has("KeyD") || g.keys.has("ArrowRight")) dx += 1;
  if (g.touch.active) {
    dx = g.touch.moveX;
    dy = g.touch.moveY;
  }
  const len = Math.hypot(dx, dy);
  if (len > 0.1) {
    dx /= len;
    dy /= len;
  } else {
    dx = Math.cos(p.facing);
    dy = Math.sin(p.facing);
  }
  p.dodgeDirX = dx;
  p.dodgeDirY = dy;
  p.dodgeT = p.dodgeDur = 0.2;
  p.iframes = 0.18;
  p.dodgeCd = 0.75 * p.stats.dodgeCdMult;
  for (let i = 0; i < 8; i++) {
    g.particles.push({
      x: p.x - dx * i * 3, y: p.y - 8 - dy * i * 3, vx: -dx * 40, vy: -dy * 40,
      life: 0.25, maxLife: 0.25, size: 6 + Math.random() * 6, color: "rgba(244,217,139,0.5)",
      kind: "glow", grav: 0, rot: 0, vrot: 0,
    });
  }
  g.audio.sfx("dodge");

  // Geada Protetora
  if (blRank(g, "d_frost")) {
    ringFx(g, p.x, p.y - 8, "#bfeeff", 110);
    for (const e of g.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) < 120 + e.r) applyEnemyStatus(g, e, "slow", 1);
    }
    g.audio.sfx("ice");
  }
  // Reflexo Celestial
  if (blRank(g, "a_reflect")) {
    for (const pr of g.projectiles) {
      if (pr.team === "enemy" && Math.hypot(pr.x - p.x, pr.y - p.y) < 140) {
        pr.team = "player";
        const near = nearestEnemy(g, pr.x, pr.y);
        const a = near ? Math.atan2(near.y - pr.y, near.x - pr.x) : p.facing;
        pr.vx = Math.cos(a) * 520;
        pr.vy = Math.sin(a) * 520;
        pr.dmg = Math.max(pr.dmg, 20);
        (pr as unknown as { reflected?: boolean }).reflected = true;
      }
    }
    ringFx(g, p.x, p.y - 8, "#ffe9a8", 130);
  }
}

function nearestEnemy(g: Game, x: number, y: number): Enemy | null {
  let best: Enemy | null = null;
  let bd = 320 * 320;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const dd = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (dd < bd) {
      bd = dd;
      best = e;
    }
  }
  return best;
}

export function playerDivine(g: Game): void {
  const p = g.player;
  if (!g.run || p.dead || g.overlay !== null || g.transition?.active) return;
  const cdStore = g as unknown as { divineCd?: number };
  if ((cdStore.divineCd || 0) > 0) return;
  const id = g.run.divine;
  const def = DIVINES[id];
  cdStore.divineCd = def.cooldown * (1 - p.stats.cooldownReduction);
  const mx = g.mouse.wx;
  const my = g.mouse.wy;

  if (id === "prometheus_flame") {
    g.zones.push(mkZone(g, "circle", p.x, p.y - 8, 140, 0, 0, 34, "fire", true, 300, "divine"));
    ringFx(g, p.x, p.y - 8, "#ff9a3d", 150);
    burst(g, p.x, p.y - 8, "#ff7a2f", 30, 300);
    g.addShake(8, 0.3);
    g.audio.sfx("fire");
    g.audio.sfx("slam");
  } else if (id === "zeus_judgment") {
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.random() * 120;
      const x = mx + Math.cos(a) * rr;
      const y = my + Math.sin(a) * rr * 0.7;
      g.timers.push({
        t: i * 0.1,
        fn: () => {
          g.telegraphs.push({
            uid: g.uid(), shape: "circle", x, y, x2: 0, y2: 0, r: 30, angle: 0, arc: 0, w: 0, h: 0,
            delay: 0.32, maxDelay: 0.32, dmg: 30, element: "lightning", color: "#9ad8ff",
            fired: false, attackRef: "divine_bolt", sourceUid: -1, knock: 80,
          });
        },
      });
    }
    g.audio.sfx("phase");
  } else if (id === "heph_wrath") {
    g.zones.push(mkZone(g, "circle", p.x, p.y - 8, 185, 0, 0, 95, "fire", true, 420, "divine"));
    ringFx(g, p.x, p.y - 8, "#ff6a2b", 200);
    burst(g, p.x, p.y - 8, "#ff5a1d", 44, 360);
    g.addShake(12, 0.45);
    g.audio.sfx("fire");
    g.audio.sfx("slam");
  } else if (id === "athena_aegis") {
    p.shield = Math.max(p.shield, 65);
    p.shieldCd = 4;
    ringFx(g, p.x, p.y - 12, "#ffe9a8", 130);
    for (const e of g.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < 130 + e.r) {
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        e.kbx += Math.cos(a) * 380;
        e.kby += Math.sin(a) * 380;
      }
    }
    g.audio.sfx("blessing");
  } else if (id === "demeter_prison") {
    ringFx(g, p.x, p.y - 8, "#bfeeff", 340);
    for (const e of g.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < 340 + e.r) {
        damageEnemy(g, e, 42, { element: "ice", noProc: true, source: "divine" });
        applyEnemyStatus(g, e, "freeze", 3);
      }
    }
    burst(g, p.x, p.y - 8, "#bfeeff", 36, 300, "shard");
    g.audio.sfx("ice");
  }
  g.emit();
}

function mkZone(
  g: Game,
  shape: import("./types").HitZone["shape"],
  x: number, y: number, r: number, angle: number, arc: number,
  dmg: number, element: import("./types").ElementId, crit: boolean, knock: number, source: string,
): import("./types").HitZone {
  return {
    uid: g.uid(), team: "player", shape, x, y, x2: 0, y2: 0, r, angle, arc, w: 0, h: 0,
    dmg, element, life: 0.2, maxLife: 0.2, activeAt: 0, hitIds: new Set(), crit, knock, source,
  };
}

// ---------------- Ataque principal / especial ----------------
export function playerAttack(g: Game, special: boolean): void {
  const p = g.player;
  if (!g.run || p.dead || g.overlay !== null || g.transition?.active) return;
  const run = g.run;
  const wid = run.weapons[run.active] || "sword_exile";
  const w = WEAPONS[wid];
  if (!w) return;
  const rt = wrt(g, run.active);
  const lv = run.weaponLv[wid] || 0;
  const lvMult = 1 + 0.2 * lv;
  p.facing = Math.atan2(g.mouse.wy - p.y, g.mouse.wx - p.x);
  p.aimX = g.mouse.wx;
  p.aimY = g.mouse.wy;

  if (special) {
    if (rt.sp > 0) return;
    rt.sp = w.special.cooldown;
    p.attackAnim = 0.26;
    p.attackAnimKind = "special";
    executeSpecial(g, wid, lvMult);
    g.emit();
    return;
  }
  if (rt.cd > 0) return;
  rt.cd = w.cooldown / p.stats.attackSpeed;
  p.attackAnim = w.cooldown * 0.9;
  p.attackAnimKind = wid;

  const critChance = p.stats.critChance + w.critBonus;
  const rollCrit = () => Math.random() < critChance;

  if (w.kind === "melee") {
    let comboMult = 1;
    if (w.combo) {
      rt.combo = rt.ct > 0 ? (rt.combo % 3) + 1 : 1;
      rt.ct = 0.8;
      comboMult = rt.combo === 3 ? 1.6 : 1;
    }
    const crit = rollCrit();
    const dmg = w.damage * lvMult * comboMult * (crit ? p.stats.critMult : 1);
    const z = mkZone(g, "arc", p.x, p.y - 6, w.range, p.facing, w.arc * DEG, dmg, w.element, crit, w.knockback, wid);
    z.life = z.maxLife = 0.17;
    z.status = w.element === "fire" ? "burn" : w.element === "poison" ? "poison" : w.element === "ice" ? "freeze" : w.element === "water" ? "wet" : undefined;
    z.statusPower = w.element === "poison" ? 1 : 1;
    z.melee = true;
    g.zones.push(z);
    g.particles.push({ x: p.x, y: p.y - 8, vx: 0, vy: 0, life: 0.16, maxLife: 0.16, size: w.range, color: w.color, kind: "slash", grav: 0, rot: p.facing, vrot: w.arc * DEG });
    if (wid === "axe_boreas" || wid === "blade_hephaestus") g.audio.sfx("slash_heavy");
    else g.audio.sfx("slash");
    if (rt.combo === 3) {
      ringFx(g, p.x, p.y - 8, w.color, 70);
      g.addShake(3, 0.12);
    }
  } else {
    const crit = rollCrit();
    const dmg = w.damage * lvMult * (crit ? p.stats.critMult : 1);
    const a = p.facing;
    const mx = p.x + Math.cos(a) * 20;
    const my = p.y - 10 + Math.sin(a) * 20;
    const speed = (w.projectileSpeed || 500) * (1 + blRank(g, "he_wind") * 0.15);
    g.projectiles.push({
      uid: g.uid(), x: mx, y: my, px: mx, py: my,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      r: w.projectileRadius || 7, dmg, baseDmg: w.damage * lvMult,
      element: w.element, team: "player", life: 1.5,
      pierce: w.pierce || 0, hitIds: new Set(), crit,
      color: w.color, kind: wid === "bow_storm" ? "arrow" : "orb",
      travel: 0, maxTravel: w.range * (1 + blRank(g, "he_wind") * 0.1),
      statusApply: wid === "scepter_underworld" ? undefined : undefined,
    });
    const pr = g.projectiles[g.projectiles.length - 1] as unknown as { source?: string };
    pr.source = wid;
    if (wid === "scepter_underworld") {
      g.projectiles[g.projectiles.length - 1].pierce = 1;
      g.projectiles[g.projectiles.length - 1].r = 9;
    }
    burst(g, mx, my, w.color, 5, 90, "glow");
    g.audio.sfx(w.kind === "bow" ? "bow" : "magic");
  }
  g.emit();
}

function executeSpecial(g: Game, wid: string, lvMult: number): void {
  const p = g.player;
  const w = WEAPONS[wid];
  const critChance = p.stats.critChance + w.critBonus;
  const roll = (mult: number): { dmg: number; crit: boolean } => {
    const crit = Math.random() < critChance;
    return { dmg: w.damage * mult * lvMult * (crit ? p.stats.critMult : 1), crit };
  };
  switch (w.special.kind) {
    case "wide_arc": {
      const r = roll(w.special.power);
      const z = mkZone(g, "circle", p.x, p.y - 8, 82, 0, 0, r.dmg, w.element, r.crit, 340, wid);
      z.life = z.maxLife = 0.24;
      z.melee = true;
      g.zones.push(z);
      ringFx(g, p.x, p.y - 8, w.color, 84);
      g.audio.sfx("slash_heavy");
      g.addShake(4, 0.18);
      break;
    }
    case "flame_arc": {
      const r = roll(w.special.power);
      const z = mkZone(g, "arc", p.x, p.y - 6, 88, p.facing, 2.9, r.dmg, "fire", r.crit, 260, wid);
      z.life = z.maxLife = 0.22;
      z.status = "burn";
      z.statusPower = 3;
      z.melee = true;
      g.zones.push(z);
      burst(g, p.x + Math.cos(p.facing) * 50, p.y - 8 + Math.sin(p.facing) * 50, "#ff7a2f", 22, 240);
      g.audio.sfx("fire");
      break;
    }
    case "arrow_fan": {
      for (let i = 0; i < 5; i++) {
        const off = (i - 2) * 0.17;
        const a = p.facing + off;
        const r = roll(w.special.power);
        const mx = p.x + Math.cos(p.facing) * 20;
        const my = p.y - 10 + Math.sin(p.facing) * 20;
        g.projectiles.push({
          uid: g.uid(), x: mx, y: my, px: mx, py: my, vx: Math.cos(a) * 880, vy: Math.sin(a) * 880,
          r: 6, dmg: r.dmg, baseDmg: w.damage * lvMult, element: "lightning", team: "player",
          life: 1.2, pierce: 0, hitIds: new Set(), crit: r.crit, color: "#9ad8ff", kind: "arrow",
          travel: 0, maxTravel: 760,
        });
        const pr = g.projectiles[g.projectiles.length - 1] as unknown as { source?: string };
        pr.source = wid;
      }
      g.audio.sfx("bow");
      break;
    }
    case "flurry": {
      for (let i = 0; i < 6; i++) {
        g.timers.push({
          t: i * 0.075,
          fn: () => {
            if (g.player.dead) return;
            const a = p.facing + (Math.random() - 0.5) * 0.5;
            const z = mkZone(g, "arc", p.x, p.y - 6, 50, a, 1.5, 9 * lvMult, "poison", false, 70, wid);
            z.life = z.maxLife = 0.12;
            z.status = "poison";
            z.statusPower = 1;
            z.melee = true;
            g.zones.push(z);
            g.audio.sfx("slash");
          },
        });
      }
      break;
    }
    case "water_wave": {
      const r = roll(w.special.power);
      const a = p.facing;
      g.projectiles.push({
        uid: g.uid(), x: p.x + Math.cos(a) * 24, y: p.y - 8 + Math.sin(a) * 24, px: p.x, py: p.y,
        vx: Math.cos(a) * 540, vy: Math.sin(a) * 540, r: 24, dmg: r.dmg, baseDmg: w.damage * lvMult,
        element: "water", team: "player", life: 1.1, pierce: 99, hitIds: new Set(), crit: r.crit,
        color: "#57c8ff", kind: "wave", travel: 0, maxTravel: 380, statusApply: "wet",
      });
      g.audio.sfx("wave");
      break;
    }
    case "ice_slam": {
      const r = roll(w.special.power);
      const z = mkZone(g, "circle", p.x, p.y - 8, 122, 0, 0, r.dmg, "ice", r.crit, 300, wid);
      z.life = z.maxLife = 0.26;
      z.status = "freeze";
      z.statusPower = 3;
      z.melee = true;
      g.zones.push(z);
      ringFx(g, p.x, p.y - 8, "#bfeeff", 124);
      burst(g, p.x, p.y - 8, "#bfeeff", 26, 260, "shard");
      g.addShake(9, 0.3);
      g.audio.sfx("slam");
      g.audio.sfx("ice");
      break;
    }
    case "shadow_zone": {
      g.fields.push({
        x: g.mouse.wx, y: g.mouse.wy, w: 0, h: 0, r: 96, life: 3.2, maxLife: 3.2, tick: 0,
        element: "shadow", dmg: 16 * lvMult, team: "player", color: "#b98cff",
      });
      ringFx(g, g.mouse.wx, g.mouse.wy, "#b98cff", 96);
      g.audio.sfx("magic");
      break;
    }
    case "block": {
      p.blockT = 1.35;
      p.blockCd = w.special.cooldown;
      ringFx(g, p.x, p.y - 12, "#ffe9a8", 60);
      g.audio.sfx("blessing");
      break;
    }
    default:
      break;
  }
}

// ---------------- Bênçãos / relíquias / recompensas ----------------
export function grantBlessing(g: Game, id: string): void {
  if (!g.run) return;
  const def = BLESSINGS[id];
  if (!def) return;
  const found = g.run.blessings.find((b) => b[0] === id);
  if (found) {
    if (found[1] < def.maxRank) found[1]++;
  } else {
    g.run.blessings.push([id, 1]);
    // efeitos imediatos de algumas bênçãos
    if (id === "af_vital") {
      recalcStats(g);
      g.player.hp = Math.min(g.player.maxHp, g.player.hp + 25);
    }
  }
  recalcStats(g);
  g.run.hp = g.player.hp;
  g.audio.sfx("blessing");
  g.emit();
}

export function grantRelic(g: Game, id: string): boolean {
  if (!g.run) return false;
  if (g.run.relics.includes(id)) return false;
  g.run.relics.push(id);
  recalcStats(g);
  g.audio.sfx("reward");
  g.emit();
  return true;
}

export function rollBlessingChoices(g: Game, count = 3): RewardChoice[] {
  const owned = new Map(g.run?.blessings || []);
  const available = BLESSING_POOL.filter((b) => (owned.get(b.id) || 0) < b.maxRank);
  const picked: RewardChoice[] = [];
  const pool = g.rng.shuffle(available);
  // tenta variedade de deuses
  const godsUsed = new Set<string>();
  for (const b of pool) {
    if (picked.length >= count) break;
    if (godsUsed.has(b.god) && picked.length < count - 1) {
      // permite repetir deus só se faltar opção
    }
    godsUsed.add(b.god);
    const rank = (owned.get(b.id) || 0) + 1;
    picked.push({
      kind: "blessing", ref: b.id, name: b.name, desc: b.desc(rank),
      rarity: b.rarity, icon: b.icon, payload: rank,
    });
  }
  while (picked.length < count) {
    const b = g.rng.pick(BLESSING_POOL);
    picked.push({ kind: "blessing", ref: b.id, name: b.name, desc: b.desc(1), rarity: b.rarity, icon: b.icon, payload: 1 });
  }
  return picked;
}

export function openBlessingReward(g: Game, title: string, cb: (() => void) | null): void {
  g.rewardTitle = title;
  g.rewardChoices = rollBlessingChoices(g, 3);
  g.rewardCb = cb;
  g.setOverlay("reward");
  g.audio.sfx("reward");
}

export function applyRewardChoice(g: Game, index: number): void {
  const choices = g.rewardChoices;
  const c = choices?.[index];
  if (!c) return;
  g.audio.sfx("ui_click");
  if (c.kind === "blessing") {
    grantBlessing(g, c.ref);
    g.addToast(`${c.name}`, c.desc, "#f4d98b");
  } else if (c.kind === "weapon") {
    const slot = (c.payload ?? 0) as number;
    if (slot >= 0 && slot <= 1 && g.run) {
      g.run.weapons[slot] = c.ref;
      if (!g.save.unlockedWeapons.includes(c.ref)) g.save.unlockedWeapons.push(c.ref);
      g.persist();
      g.addToast(`${WEAPONS[c.ref]?.name || c.name} equipada`, `Slot ${slot + 1}.`, "#f4d98b");
    }
  } else if (c.kind === "relic") {
    grantRelic(g, c.ref);
    g.addToast(c.name, c.desc, "#c77dff");
  } else if (c.kind === "coins") {
    if (g.run) g.run.gold += c.payload || 0;
  } else if (c.kind === "potion") {
    if (g.run) g.run.potions = Math.min(maxPotions(g), g.run.potions + 1);
  }
  g.rewardChoices = null;
  const cb = g.rewardCb;
  g.rewardCb = null;
  g.setOverlay(null);
  if (cb) cb();
  saveCheckpoint(g);
  g.emit();
}

// ---------------- Lojas ----------------
export function buildShopStock(g: Game): void {
  const nodeIdx = g.nodeIndex >= 0 ? g.nodeIndex : 1;
  const rng = new Rng((g.run?.seed || 1234) * 31 + nodeIdx * 101);
  const chapter = nodeByIndex(nodeIdx).chapter;
  const items: ShopItem[] = [];
  let uid = 1;
  const push = (it: Omit<ShopItem, "uid">) => items.push({ uid: uid++, ...it });

  push({ kind: "potion", name: "Poção de Cura", desc: "Recupera 35 pontos de vida. Cumulativa até o limite.", price: 25, ref: "potion", rarity: "common", sold: false });
  push({ kind: "heal25", name: "Bênção de Caronte", desc: "Recupera imediatamente 25% da vida máxima.", price: 20, ref: "heal25", rarity: "common", sold: false });

  // item defensivo/econômico variável
  if (rng.chance(0.5)) {
    push({ kind: "maxhp", name: "Coração de Bronze", desc: "Aumenta em 10 a vida máxima e cura 10 agora.", price: 45, ref: "maxhp", rarity: "rare", sold: false, payload: 10 });
  } else {
    push({ kind: "shield", name: "Carga de Égide", desc: "Concede um escudo de 35 pontos que absorve dano.", price: 35, ref: "shield", rarity: "rare", sold: false });
  }

  // bênção
  const bdef = rng.pick(BLESSING_POOL);
  const brarity = bdef.rarity;
  const bprice = 40 + (brarity === "common" ? 0 : brarity === "rare" ? 20 : brarity === "epic" ? 45 : 70);
  push({ kind: "blessing", name: bdef.name, desc: bdef.desc(1), price: bprice, ref: bdef.id, rarity: brarity, sold: false });

  // arma ou relíquia ou divina conforme capítulo
  if (chapter >= 2 && rng.chance(0.4)) {
    const d = rng.pick(Object.values(DIVINES).filter((x) => x.price > 0));
    push({ kind: "divine", name: d.name, desc: d.desc, price: d.price, ref: d.id, rarity: "legendary", sold: false });
  } else if (rng.chance(0.45)) {
    const r = rng.pick(RELIC_POOL);
    push({ kind: "relic", name: r.name, desc: r.desc, price: r.price, ref: r.id, rarity: r.rarity, sold: false });
  } else {
    const wid = rng.pick(WEAPON_ORDER.filter((w) => w !== "sword_exile"));
    const w = WEAPONS[wid];
    push({ kind: "weapon", name: w.name, desc: `${w.trait} ${w.desc}`, price: w.price, ref: wid, rarity: "rare", sold: false });
  }

  // sexto item: upgrade / reroll / poção extra
  const roll = rng.next();
  if (roll < 0.4) {
    push({ kind: "weaponUp", name: "Forja de Hefesto", desc: "A arma ativa ganha +20% de dano permanentemente nesta tentativa.", price: 50, ref: "weaponUp", rarity: "epic", sold: false });
  } else if (roll < 0.75) {
    push({ kind: "reroll", name: "Atualizar Estoque", desc: "Caronte traz novas mercadorias (uma vez por visita).", price: 20, ref: "reroll", rarity: "common", sold: false });
  } else {
    push({ kind: "potion", name: "Poção de Cura Grande", desc: "Mais uma poção para a jornada.", price: 25, ref: "potion", rarity: "common", sold: false });
  }
  g.shopItems = items;
  g.shopNode = g.nodeIndex;
}

export function buyShopItem(g: Game, index: number): void {
  const item = g.shopItems?.[index];
  if (!item || item.sold || !g.run) return;
  const discount = hasRelic(g, "charon_amulet") ? 0.8 : 1;
  const price = Math.round(item.price * discount);
  if (g.run.gold < price) {
    g.audio.sfx("denied");
    g.addToast("Ouro insuficiente", `Faltam ${price - g.run.gold} moedas.`, "#ff8a8a");
    return;
  }
  if (item.kind === "potion" && g.run.potions >= maxPotions(g)) {
    g.audio.sfx("denied");
    g.addToast("Capacidade máxima de poções", "Use poções antes de comprar mais.", "#ff8a8a");
    return;
  }
  g.run.gold -= price;
  item.sold = true;
  g.audio.sfx("buy");

  switch (item.kind) {
    case "potion":
      g.run.potions = Math.min(maxPotions(g), g.run.potions + 1);
      g.addToast("Poção adquirida", `${g.run.potions}/${maxPotions(g)} poções.`, "#7dff9b");
      break;
    case "heal25":
      healPlayer(g, g.player.maxHp * 0.25 * g.player.stats.healMult);
      g.addToast("Vida restaurada", "+25% da vida máxima.", "#7dff9b");
      break;
    case "maxhp":
      g.run.bonusMaxHp += item.payload || 10;
      recalcStats(g);
      g.player.hp = Math.min(g.player.maxHp, g.player.hp + (item.payload || 10));
      g.run.hp = g.player.hp;
      g.addToast("Vida máxima aumentada", `Agora ${g.player.maxHp} de vida.`, "#ff9a3d");
      break;
    case "shield":
      g.player.shield = Math.max(g.player.shield, 35);
      g.addToast("Escudo concedido", "35 pontos de absorção.", "#9ad8ff");
      break;
    case "blessing":
      grantBlessing(g, item.ref);
      g.addToast(item.name, item.desc, "#f4d98b");
      break;
    case "relic":
      if (!grantRelic(g, item.ref)) {
        g.run.gold += price;
        item.sold = false;
        g.addToast("Relíquia já possuída", "Você já carrega esta relíquia.", "#ff8a8a");
        return;
      }
      g.addToast("Relíquia obtida", item.name, "#c77dff");
      break;
    case "divine":
      g.run.divine = item.ref;
      (g as unknown as { divineCd?: number }).divineCd = 0;
      g.addToast("Habilidade divina equipada", DIVINES[item.ref]?.name, "#9ad8ff");
      break;
    case "weaponUp": {
      const wid = g.run.weapons[g.run.active];
      g.run.weaponLv[wid] = (g.run.weaponLv[wid] || 0) + 1;
      g.addToast("Arma aprimorada", `${WEAPONS[wid]?.name} +${g.run.weaponLv[wid]}`, "#ffd23d");
      break;
    }
    case "weapon": {
      const wid = item.ref;
      if (!g.save.unlockedWeapons.includes(wid)) {
        g.save.unlockedWeapons.push(wid);
        g.persist();
      }
      const w = WEAPONS[wid];
      g.rewardTitle = `${w.name} — equipar agora?`;
      g.rewardChoices = [
        { kind: "weapon", ref: wid, name: `Equipar no Slot 1`, desc: `Substitui ${WEAPONS[g.run.weapons[0]]?.name} no primeiro slot.`, rarity: w.price >= 90 ? "epic" : "rare", icon: w.icon, payload: 0 },
        { kind: "weapon", ref: wid, name: `Equipar no Slot 2`, desc: `Substitui ${WEAPONS[g.run.weapons[1]]?.name} no segundo slot.`, rarity: w.price >= 90 ? "epic" : "rare", icon: w.icon, payload: 1 },
        { kind: "weapon", ref: wid, name: "Apenas desbloquear", desc: "Fica disponível no Arsenal do Santuário para próximas tentativas.", rarity: "common", icon: "chest", payload: -1 },
      ];
      g.setOverlay("reward");
      g.addToast("Arma adquirida!", `${w.name} desbloqueada permanentemente.`, "#ffd23d");
      break;
    }
    case "reroll":
      g.addToast("Caronte reorganiza o estoque...", "", "#ffd98a");
      buildShopStock(g);
      break;
    default:
      break;
  }
  saveCheckpoint(g);
  g.emit();
}

// ---------------- Baús / interação ----------------
export function openChest(g: Game, c: Chest): void {
  if (c.opened) return;
  c.opened = true;
  g.audio.sfx("chest");
  burst(g, c.x + 9, c.y + 6, "#ffd23d", 18, 200);
  if (c.lootKind === "coins") {
    spawnCoinBurst(g, c.x + 9, c.y, c.amount);
    g.addToast("Baú aberto", `+${c.amount} moedas.`, "#ffd23d");
  } else if (c.lootKind === "potion") {
    if (g.run) g.run.potions = Math.min(maxPotions(g), g.run.potions + 1);
    g.addToast("Baú aberto", "Poção de cura obtida!", "#7dff9b");
  } else if (c.lootKind === "weapon") {
    const wid = c.lootRef;
    const w = WEAPONS[wid];
    if (w && g.run) {
      if (!g.save.unlockedWeapons.includes(wid)) {
        g.save.unlockedWeapons.push(wid);
        g.persist();
      }
      g.rewardTitle = `Arma encontrada: ${w.name}`;
      g.rewardChoices = [
        { kind: "weapon", ref: wid, name: `Equipar no Slot 1`, desc: w.trait, rarity: "rare", icon: w.icon, payload: 0 },
        { kind: "weapon", ref: wid, name: `Equipar no Slot 2`, desc: w.trait, rarity: "rare", icon: w.icon, payload: 1 },
        { kind: "weapon", ref: wid, name: "Deixar no baú", desc: "A arma permanece desbloqueada no Arsenal do Santuário.", rarity: "common", icon: w.icon, payload: -1 },
      ];
      g.setOverlay("reward");
      g.audio.sfx("reward");
    }
  } else if (c.lootKind === "relic") {
    const rid = c.lootRef;
    if (grantRelic(g, rid)) {
      const r = RELICS[rid];
      g.addToast("Relíquia encontrada!", r?.name, "#c77dff");
    } else {
      spawnCoinBurst(g, c.x + 9, c.y, 60);
      g.addToast("Relíquia repetida", "Convertida em 60 moedas.", "#ffd23d");
    }
  } else if (c.lootKind === "mixed") {
    spawnCoinBurst(g, c.x + 9, c.y, c.amount);
    if (g.rng.chance(0.5) && g.run) g.run.potions = Math.min(maxPotions(g), g.run.potions + 1);
    g.addToast("Tesouro!", `${c.amount} moedas${g.rng.chance(0.5) ? " e uma poção" : ""}.`, "#ffd23d");
  }
  g.emit();
}

export function doInteract(g: Game): void {
  if (g.overlay !== null || g.transition?.active || !g.level) return;
  const p = g.player;
  // baús
  let bestChest: Chest | null = null;
  let bestD = 52 * 52;
  for (const c of g.level.chests) {
    if (c.opened) continue;
    const d = (c.x + 9 - p.x) ** 2 + (c.y + 8 - p.y) ** 2;
    if (d < bestD) {
      bestD = d;
      bestChest = c;
    }
  }
  if (bestChest) {
    openChest(g, bestChest);
    return;
  }
  // interativos
  let bestIt: import("./types").Interactable | null = null;
  let bestID = 60 * 60;
  for (const it of g.level.interactables) {
    if (!it.enabled) continue;
    const d = (it.x - p.x) ** 2 + (it.y - p.y) ** 2;
    if (d < (it.r + 26) ** 2 && d < bestID) {
      bestID = d;
      bestIt = it;
    }
  }
  if (!bestIt) return;
  const it = bestIt;
  g.audio.sfx("ui_click");
  if (it.kind === "merchant") {
    if (!g.shopItems || g.shopNode !== g.nodeIndex) buildShopStock(g);
    g.setOverlay("shop");
  } else if (it.kind === "altar") {
    g.sanctuaryTab = "altar";
    g.setOverlay("sanctuary");
  } else if (it.kind === "rack") {
    g.sanctuaryTab = "rack";
    g.setOverlay("sanctuary");
  } else if (it.kind === "dummy") {
    g.addToast("Manequim de treino", "Ataque com o mouse para testar alcance, dano e efeitos.", "#cfc8b8");
  } else if (it.kind === "portal") {
    if (it.ref === "start") {
      startFreshRun(g);
    } else if (it.ref.startsWith("node:")) {
      const n = parseInt(it.ref.split(":")[1], 10);
      g.audio.sfx("portal");
      g.travelToNode(n);
    }
  }
}

// ---------------- Progressão permanente ----------------
export function buyPermUpgrade(g: Game, key: keyof import("./types").PermUpgrades): void {
  const def = PERM_UPGRADE_DEFS.find((d) => d.key === key);
  if (!def) return;
  const lv = g.save.perm[key];
  if (lv >= def.max) return;
  const cost = def.cost(lv);
  if (g.save.essence < cost) {
    g.audio.sfx("denied");
    g.addToast("Essência insuficiente", `Derrote chefes e conclua tentativas para ganhar Essência Divina.`, "#c77dff");
    return;
  }
  g.save.essence -= cost;
  g.save.perm[key]++;
  g.persist();
  g.audio.sfx("reward");
  if (g.scene === "sanctuary") {
    recalcStats(g);
    g.player.hp = g.player.maxHp;
    if (g.run) g.run.hp = g.player.maxHp;
  }
  g.addToast(def.name, `Nível ${g.save.perm[key]} — ${def.desc(g.save.perm[key])}`, "#f4d98b");
  g.emit();
}

export function setLoadoutWeapon(g: Game, slot: 0 | 1, weaponId: string): void {
  if (!g.save.unlockedWeapons.includes(weaponId) && weaponId !== "sword_exile") return;
  g.save.loadout[slot] = weaponId;
  g.persist();
  if (g.run && g.nodeIndex === -1) g.run.weapons = [g.save.loadout[0], g.save.loadout[1]];
  g.audio.sfx("ui_click");
  g.emit();
}

// ---------------- Snapshot da UI ----------------
export function buildSnapshot(g: Game): UISnapshot {
  const p = g.player;
  const run = g.run;
  const node = g.nodeIndex >= 0 ? nodeByIndex(g.nodeIndex) : null;
  const bossEnemy = g.enemies.find((e) => e.isBoss && !e.dead);
  const activeWid = run?.weapons[run.active] || "sword_exile";
  const activeWeapon = WEAPONS[activeWid];
  const wrtStore = (g as unknown as { wrt?: Record<number, WeaponRT> }).wrt;
  const wslot = wrtStore?.[run?.active ?? 0];
  const divineId = run?.divine || "prometheus_flame";
  const divineDef = DIVINES[divineId];
  const divineCd = (g as unknown as { divineCd?: number }).divineCd || 0;

  const blessingHud = (run?.blessings || []).map(([id, rank]) => {
    const b = BLESSINGS[id];
    return { id, name: b?.name || id, icon: b?.icon || "bolt", rarity: (b?.rarity || "common") as Rarity, rank, desc: b?.desc(rank) || "", god: b?.god || "" };
  });
  const relicHud = (run?.relics || []).map((id) => {
    const r = RELICS[id];
    return { id, name: r?.name || id, icon: r?.icon || "relic-heart", rarity: (r?.rarity || "common") as Rarity, desc: r?.desc || "" };
  });

  let prompt: string | null = null;
  if (g.scene !== "menu" && g.overlay === null && g.level) {
    let near = false;
    for (const c of g.level.chests) {
      if (!c.opened && (c.x + 9 - p.x) ** 2 + (c.y + 8 - p.y) ** 2 < 52 * 52) {
        prompt = "E · Abrir baú";
        near = true;
        break;
      }
    }
    if (!near) {
      for (const it of g.level.interactables) {
        if (it.enabled && (it.x - p.x) ** 2 + (it.y - p.y) ** 2 < (it.r + 26) ** 2) {
          prompt = `E · ${it.label}`;
          break;
        }
      }
    }
  }

  const objective = (() => {
    if (g.scene === "menu") return "";
    if (g.nodeIndex === -1) return "Prepare-se e entre no Portal da Campanha";
    if (node?.kind === "boss") return bossEnemy ? `Derrote ${bossEnemy.name}` : "Chefe derrotado — use o portal";
    const uncleared = g.level?.rooms.filter((r) => !r.cleared && r.waves.length > 0 && r.kind !== "treasure");
    if (uncleared && uncleared.length > 0) {
      const activated = uncleared.some((r) => (r as unknown as { activated?: boolean }).activated);
      return activated ? "Elimine todos os inimigos da sala" : "Explore as câmaras e inicie os combates";
    }
    return "Use o portal para avançar";
  })();

  return {
    screen: g.scene === "menu" ? "menu" : "game",
    overlay: g.overlay,
    hp: Math.max(0, Math.round(p.hp)),
    maxHp: Math.round(p.maxHp),
    shield: Math.round(p.shield),
    gold: run?.gold ?? 0,
    essence: g.save.essence,
    potions: run?.potions ?? 0,
    maxPotions: maxPotions(g),
    weapons: (run?.weapons || g.save.loadout).map((id, i) => {
      const w = WEAPONS[id];
      const slotRt = wrtStore?.[i];
      return {
        id, name: w?.name || id, icon: w?.icon || "sword", element: w?.element || "physical",
        level: run?.weaponLv[id] || 0,
        specialName: w?.special.name || "",
        specialCd: i === (run?.active ?? 0) ? slotRt?.sp || 0 : 0,
        specialCdMax: w?.special.cooldown || 1,
        key: i === 0 ? "Q/1" : "Q/2",
      };
    }),
    active: run?.active ?? 0,
    divineId,
    divineName: divineDef?.name || "",
    divineIcon: divineDef?.icon || "divine-flame",
    divineCd,
    divineCdMax: divineDef?.cooldown || 8,
    dodgeReady: clamp(1 - p.dodgeCd / p.dodgeCdMax, 0, 1),
    blockReady: clamp(1 - p.blockCd / 5, 0, 1),
    blessings: blessingHud,
    relics: relicHud,
    region: node?.region || "Santuário da Última Chama",
    nodeName: node?.name || "Santuário da Última Chama",
    chapter: node?.chapter ?? -1,
    nodeIndex: g.nodeIndex,
    nodeTotal: 16,
    boss: bossEnemy && g.bossBanner === null === false ? {
      name: bossEnemy.bossDef?.name || bossEnemy.name || "",
      title: bossEnemy.bossDef?.title || "",
      hp: Math.max(0, Math.round(bossEnemy.hp)),
      maxHp: bossEnemy.maxHp,
      phase: bossEnemy.phase || 1,
      phases: bossEnemy.bossId === "zeus" ? 3 : 2,
    } : bossEnemy ? {
      name: bossEnemy.bossDef?.name || bossEnemy.name || "",
      title: bossEnemy.bossDef?.title || "",
      hp: Math.max(0, Math.round(bossEnemy.hp)),
      maxHp: bossEnemy.maxHp,
      phase: bossEnemy.phase || 1,
      phases: bossEnemy.bossId === "zeus" ? 3 : 2,
    } : null,
    prompt,
    toasts: g.toasts,
    rewardChoices: g.rewardChoices,
    rewardTitle: g.rewardTitle,
    shopItems: g.shopItems,
    shopGold: run?.gold ?? 0,
    shopTitle: node?.name || "Loja",
    death: g.deathStats,
    victory: g.victoryStats,
    runStats: { kills: run?.kills || 0, time: g.runTime, damage: Math.round(run?.damage || 0), bosses: run?.bosses.length || 0 },
    settings: g.save.settings,
    perm: g.save.perm,
    unlockedWeapons: g.save.unlockedWeapons,
    loadout: g.save.loadout,
    saveExists: !!g.save.run || g.save.essence > 0 || g.save.stats.runs > 0,
    debug: g.save.settings.debug
      ? { fps: g.fps, px: Math.round(p.x), py: Math.round(p.y), scene: `${g.scene}${g.nodeIndex >= 0 ? `:${g.nodeIndex}` : ""}`, enemies: g.enemies.length, projectiles: g.projectiles.length, zones: g.zones.length }
      : null,
    playerStats: p.stats,
    dialog: g.dialog,
    transitioning: !!g.transition?.active,
    transitionLabel: g.transition?.label || "",
    transitionSub: g.transition?.sub || "",
    flashFade: 0,
    lowHp: p.hp / p.maxHp < 0.3,
    objective,
    canPortal: !!g.level?.portal?.enabled,
    ...({ sanctuaryTab: g.sanctuaryTab } as object),
  } as UISnapshot;
}
