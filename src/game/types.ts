// ============================================================
// OLYMPUS: FALL OF THE GODS — Tipos centrais
// ============================================================

export type ElementId =
  | "physical"
  | "fire"
  | "poison"
  | "lightning"
  | "ice"
  | "water"
  | "shadow";

export type Rarity = "common" | "rare" | "epic" | "legendary";

export type ThemeId = "tartarus" | "crete" | "sanctuary" | "olympus";

export type NodeKind = "sanctuary" | "phase" | "shop" | "boss";

export type OverlayId =
  | null
  | "pause"
  | "inventory"
  | "map"
  | "settings"
  | "controls"
  | "reward"
  | "shop"
  | "death"
  | "victory"
  | "dialog"
  | "sanctuary";

export interface Vec {
  x: number;
  y: number;
}

// ---------------- Definições de dados ----------------

export interface SpecialDef {
  name: string;
  desc: string;
  cooldown: number;
  kind: string;
  power: number;
}

export interface WeaponDef {
  id: string;
  name: string;
  icon: string;
  kind: "melee" | "bow" | "magic";
  damage: number;
  cooldown: number;
  range: number;
  arc: number; // graus
  element: ElementId;
  critBonus: number;
  knockback: number;
  special: SpecialDef;
  desc: string;
  color: string;
  combo: boolean;
  projectileSpeed?: number;
  projectileRadius?: number;
  pierce?: number;
  price: number;
  trait: string;
}

export interface BlessingDef {
  id: string;
  name: string;
  god: string;
  icon: string;
  rarity: Rarity;
  maxRank: number;
  desc: (rank: number) => string;
}

export interface RelicDef {
  id: string;
  name: string;
  icon: string;
  rarity: Rarity;
  desc: string;
  price: number;
}

export interface DivineDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  cooldown: number;
  price: number;
  color: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  sprite: string;
  kind: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  range: number;
  attackCd: number;
  windup: number;
  element: ElementId;
  coinMin: number;
  coinMax: number;
  theme: ThemeId;
  desc: string;
}

export interface BossDef {
  id: string;
  name: string;
  title: string;
  sprite: string;
  hp: number;
  radius: number;
  damage: number;
  chapter: number;
  intro: string;
  theme: ThemeId;
}

export interface NodeDef {
  index: number;
  chapter: number; // 0..3 (fases) / -1 santuário
  kind: NodeKind;
  id: string;
  region: string;
  name: string;
  subtitle: string;
  desc: string;
  theme: ThemeId;
  boss?: string;
}

export interface PermUpgrades {
  vitality: number;
  might: number;
  pots: number;
  crit: number;
  gold: number;
}

export interface GameSettings {
  music: number; // 0..1
  sfx: number; // 0..1
  shake: boolean;
  debug: boolean;
}

export interface RunSnapshot {
  version: number;
  node: number;
  seed: number;
  hp: number;
  maxHpBonus: number;
  gold: number;
  potions: number;
  weapons: string[];
  weaponLv: Record<string, number>;
  active: number;
  blessings: [string, number][];
  relics: string[];
  divine: string;
  time: number;
  kills: number;
  damageDealt: number;
  bosses: string[];
  potionsUsed: number;
}

export interface SaveData {
  version: number;
  settings: GameSettings;
  essence: number;
  perm: PermUpgrades;
  unlockedWeapons: string[];
  loadout: [string, string];
  best: { time: number; chapter: number; bosses: number };
  stats: { runs: number; victories: number; kills: number; deaths: number };
  run: RunSnapshot | null;
}

// ---------------- Entidades em runtime ----------------

export interface StatusState {
  burnT: number;
  burnStacks: number;
  burnTick: number;
  poisonT: number;
  poisonStacks: number;
  poisonTick: number;
  slowT: number;
  slowFactor: number;
  freeze: number;
  wetT: number;
  weakT: number;
  markT: number;
  shockT: number;
}

export interface PlayerStats {
  maxHp: number;
  damageMult: number;
  attackSpeed: number;
  critChance: number;
  critMult: number;
  armor: number;
  speed: number;
  cooldownReduction: number;
  healMult: number;
  dodgeCdMult: number;
  knockMult: number;
  resist: Record<ElementId, number>;
  lifestealOnShadow: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  facing: number; // radianos (mirar)
  moveAngle: number;
  moving: boolean;
  walkT: number;
  aimX: number;
  aimY: number;
  dodgeT: number;
  dodgeDur: number;
  dodgeCd: number;
  dodgeCdMax: number;
  dodgeDirX: number;
  dodgeDirY: number;
  iframes: number;
  hitFlash: number;
  hurtT: number;
  dead: boolean;
  deadT: number;
  attackAnim: number;
  attackAnimKind: string;
  combo: number;
  comboResetT: number;
  blockT: number;
  blockCd: number;
  shield: number;
  shieldCd: number;
  potionT: number;
  invulnT: number;
  bloodStacks: number;
  bloodT: number;
  phoenixUsed: boolean;
  stats: PlayerStats;
}

export type EnemyState =
  | "idle"
  | "patrol"
  | "chase"
  | "windup"
  | "attack"
  | "recover"
  | "stun"
  | "dead";

export interface Enemy {
  uid: number;
  defId: string;
  elite: "" | "explosive" | "swift" | "armored" | "vampiric" | "elemental";
  x: number;
  y: number;
  vx: number;
  vy: number;
  kbx: number;
  kby: number;
  r: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  facing: number;
  state: EnemyState;
  stateT: number;
  attackCd: number;
  windup: number;
  animT: number;
  hitFlash: number;
  dead: boolean;
  deathT: number;
  stunT: number;
  isBoss: boolean;
  bossId?: string;
  phase?: number;
  attackName?: string;
  castT?: number;
  castDur?: number;
  castData?: Record<string, number>;
  nextAttackAt?: number;
  patternStep?: number;
  homeX?: number;
  homeY?: number;
  wanderA?: number;
  separationX?: number;
  separationY?: number;
  status: StatusState;
  tint?: string;
  scale?: number;
  name?: string;
  bossDef?: BossDef;
}

export interface Projectile {
  uid: number;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  baseDmg: number;
  element: ElementId;
  team: "player" | "enemy";
  life: number;
  pierce: number;
  hitIds: Set<number>;
  crit: boolean;
  color: string;
  kind: string;
  travel: number;
  maxTravel: number;
  statusApply?: string;
  statusPower?: number;
  chain?: number;
  noWall?: boolean;
  homing?: number;
  heal?: number;
}

export interface HitZone {
  uid: number;
  team: "player" | "enemy";
  shape: "circle" | "arc" | "rect" | "segment";
  x: number;
  y: number;
  x2: number;
  y2: number;
  r: number;
  angle: number;
  arc: number;
  w: number;
  h: number;
  dmg: number;
  element: ElementId;
  life: number;
  maxLife: number;
  activeAt: number;
  hitIds: Set<number>;
  crit: boolean;
  knock: number;
  source: string;
  statusApply?: string;
  statusPower?: number;
  hitOnce?: boolean;
  status?: string;
  melee?: boolean;
}

export interface Telegraph {
  uid: number;
  shape: "circle" | "cone" | "rect" | "ring" | "line";
  x: number;
  y: number;
  x2: number;
  y2: number;
  r: number;
  angle: number;
  arc: number;
  w: number;
  h: number;
  delay: number;
  maxDelay: number;
  dmg: number;
  element: ElementId;
  color: string;
  fired: boolean;
  attackRef: string;
  sourceUid: number;
  knock: number;
  statusApply?: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: "spark" | "smoke" | "ring" | "slash" | "leaf" | "ash" | "snow" | "glow" | "shard" | "bolt" | "spore";
  grav: number;
  rot: number;
  vrot: number;
}

export interface FloatText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  size: number;
  crit: boolean;
}

export interface Pickup {
  uid: number;
  kind: "coin" | "potion" | "heart" | "weapon" | "relic" | "blessing" | "essence";
  x: number;
  y: number;
  vx: number;
  vy: number;
  amount: number;
  refId: string;
  t: number;
  magnet: boolean;
}

export interface Chest {
  uid: number;
  x: number;
  y: number;
  kind: "wood" | "bronze" | "gold" | "relic";
  opened: boolean;
  lootKind: "coins" | "potion" | "weapon" | "relic" | "blessing" | "mixed";
  lootRef: string;
  amount: number;
}

export interface Door {
  uid: number;
  x: number;
  y: number;
  w: number;
  h: number;
  tx: number;
  ty: number;
  vertical: boolean;
  locked: boolean;
  gate: boolean; // portão de passagem entre salas
}

export interface Solid {
  uid?: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "wall" | "pillar" | "block" | "counter" | "altar" | "statue" | "rack" | "dummy" | "throne" | "brazier";
  height: number;
  breakable?: boolean;
  broken?: boolean;
  light?: string;
}

export interface Interactable {
  uid: number;
  kind: "portal" | "chest" | "merchant" | "altar" | "rack" | "dummy" | "statue" | "gate" | "fire";
  x: number;
  y: number;
  r: number;
  label: string;
  ref: string;
  enabled: boolean;
}

export interface Trap {
  x: number;
  y: number;
  w: number;
  h: number;
  period: number;
  offset: number;
  kind: "spikes" | "firevent" | "lightning";
}

export interface RoomDef {
  id: string;
  name: string;
  tx: number; // tile coords
  ty: number;
  tw: number;
  th: number;
  kind: "entry" | "combat" | "corridor" | "treasure" | "safe" | "boss";
  waves: string[][]; // grupos de defIds
  eliteChance: number;
  cleared: boolean;
  reward: string;
}

export interface Level {
  nodeIndex: number;
  theme: ThemeId;
  wTiles: number;
  hTiles: number;
  tile: number;
  tiles: Uint8Array; // 0 void,1 floor,2 wall,3 hazard
  variant: number;
  rooms: RoomDef[];
  solids: Solid[];
  doors: Door[];
  chests: Chest[];
  interactables: Interactable[];
  traps: Trap[];
  spawnPoints: Vec[];
  playerSpawn: Vec;
  portal: Interactable | null;
  decor: DecorItem[];
  name: string;
  ambient: string;
  hazardElement: ElementId;
}

export interface DecorItem {
  x: number;
  y: number;
  kind: string;
  scale: number;
  seed: number;
}

export interface ShopItem {
  uid: number;
  kind: "potion" | "heal25" | "maxhp" | "weaponUp" | "weapon" | "blessing" | "shield" | "reroll" | "relic" | "divine" | "essence";
  name: string;
  desc: string;
  price: number;
  ref: string;
  rarity: Rarity;
  sold: boolean;
  payload?: number;
}

export interface RewardChoice {
  kind: "blessing" | "weapon" | "relic" | "divine" | "coins" | "potion";
  ref: string;
  name: string;
  desc: string;
  rarity: Rarity;
  icon: string;
  payload?: number;
}

export interface Toast {
  id: number;
  text: string;
  sub?: string;
  t: number;
  color?: string;
}

export interface DeathStats {
  region: string;
  nodeName: string;
  chapter: number;
  bosses: string[];
  kills: number;
  damage: number;
  time: number;
  gold: number;
  essence: number;
}

export interface VictoryStats {
  time: number;
  kills: number;
  damage: number;
  bosses: string[];
  blessings: [string, number][];
  relics: string[];
  weapons: string[];
  essence: number;
}

export interface HudWeapon {
  id: string;
  name: string;
  icon: string;
  element: ElementId;
  level: number;
  specialName: string;
  specialCd: number;
  specialCdMax: number;
  key: string;
}

export interface UISnapshot {
  screen: "menu" | "game";
  overlay: OverlayId;
  hp: number;
  maxHp: number;
  shield: number;
  gold: number;
  essence: number;
  potions: number;
  maxPotions: number;
  weapons: HudWeapon[];
  active: number;
  divineId: string;
  divineName: string;
  divineIcon: string;
  divineCd: number;
  divineCdMax: number;
  dodgeReady: number; // 0..1
  blockReady: number;
  blessings: { id: string; name: string; icon: string; rarity: Rarity; rank: number; desc: string; god: string }[];
  relics: { id: string; name: string; icon: string; rarity: Rarity; desc: string }[];
  region: string;
  nodeName: string;
  chapter: number;
  nodeIndex: number;
  nodeTotal: number;
  boss: { name: string; title: string; hp: number; maxHp: number; phase: number; phases: number } | null;
  prompt: string | null;
  toasts: Toast[];
  rewardChoices: RewardChoice[] | null;
  rewardTitle: string;
  shopItems: ShopItem[] | null;
  shopGold: number;
  shopTitle: string;
  death: DeathStats | null;
  victory: VictoryStats | null;
  runStats: { kills: number; time: number; damage: number; bosses: number };
  settings: GameSettings;
  perm: PermUpgrades;
  unlockedWeapons: string[];
  loadout: [string, string];
  saveExists: boolean;
  debug: { fps: number; px: number; py: number; scene: string; enemies: number; projectiles: number; zones: number } | null;
  playerStats: PlayerStats | null;
  dialog: { title: string; body: string; speaker: string } | null;
  transitioning: boolean;
  transitionLabel: string;
  transitionSub: string;
  flashFade: number;
  lowHp: boolean;
  objective: string;
  canPortal: boolean;
}
