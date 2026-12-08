// ============================================================
// OLYMPUS — Dados, RNG, save e tabelas reutilizáveis
// ============================================================
import type {
  BlessingDef,
  BossDef,
  DivineDef,
  EnemyDef,
  GameSettings,
  NodeDef,
  PermUpgrades,
  RelicDef,
  SaveData,
  WeaponDef,
} from "./types";

export const SAVE_KEY = "olympus_fall_gods_save_v1";
export const SAVE_VERSION = 1;

export const DEFAULT_SETTINGS: GameSettings = {
  music: 0.55,
  sfx: 0.8,
  shake: true,
  debug: false,
};

export const DEFAULT_PERM: PermUpgrades = {
  vitality: 0,
  might: 0,
  pots: 0,
  crit: 0,
  gold: 0,
};

// ---------------- RNG com seed ----------------
export class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0 || 1;
  }
  next(): number {
    // mulberry32
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number): number {
    return a + this.next() * (b - a);
  }
  int(a: number, b: number): number {
    return Math.floor(this.range(a, b + 1));
  }
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  shuffle<T>(arr: T[]): T[] {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

export function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---------------- Armas (8) ----------------
export const WEAPONS: Record<string, WeaponDef> = {
  sword_exile: {
    id: "sword_exile",
    name: "Espada do Exilado",
    icon: "sword",
    kind: "melee",
    damage: 18,
    cooldown: 0.42,
    range: 60,
    arc: 105,
    element: "physical",
    critBonus: 0,
    knockback: 150,
    combo: true,
    color: "#d9e2f2",
    price: 0,
    trait: "Combo de 3 golpes; o terceiro causa 60% a mais.",
    desc: "Lâmina gasta, mas fiel. Forjada para um guerreiro que não pode morrer de novo.",
    special: {
      name: "Corte do Exílio",
      desc: "Amplo corte circular que atinge todos os inimigos ao redor.",
      cooldown: 3.4,
      kind: "wide_arc",
      power: 2.0,
    },
  },
  blade_hephaestus: {
    id: "blade_hephaestus",
    name: "Lâmina de Hefesto",
    icon: "fire-sword",
    kind: "melee",
    damage: 22,
    cooldown: 0.5,
    range: 58,
    arc: 98,
    element: "fire",
    critBonus: 0,
    knockback: 150,
    combo: true,
    color: "#ff8a3d",
    price: 70,
    trait: "Aplica Queimadura. Especial: arco de chamas.",
    desc: "Forjada nas forjas do deus ferreiro, ainda pulsa com fogo divino.",
    special: {
      name: "Arco de Chamas",
      desc: "Varredura flamejante que queima todos os atingidos.",
      cooldown: 4.2,
      kind: "flame_arc",
      power: 1.5,
    },
  },
  bow_storm: {
    id: "bow_storm",
    name: "Arco da Tempestade",
    icon: "bow",
    kind: "bow",
    damage: 20,
    cooldown: 0.6,
    range: 720,
    arc: 0,
    element: "lightning",
    critBonus: 0.2,
    knockback: 60,
    combo: false,
    color: "#7fd8ff",
    projectileSpeed: 820,
    projectileRadius: 6,
    pierce: 0,
    price: 85,
    trait: "+20% de crítico. Críticos convocam um raio com dano total de 150%.",
    desc: "Arco de chifre e bronze eletrificado. Cada corda solta trovões.",
    special: {
      name: "Sequência Tempestuosa",
      desc: "Dispara 5 flechas elétricas em leque rápido.",
      cooldown: 3.8,
      kind: "arrow_fan",
      power: 0.85,
    },
  },
  daggers_hydra: {
    id: "daggers_hydra",
    name: "Adagas da Hidra",
    icon: "daggers",
    kind: "melee",
    damage: 9,
    cooldown: 0.22,
    range: 46,
    arc: 82,
    element: "poison",
    critBonus: 0.05,
    knockback: 55,
    combo: false,
    color: "#7dff9b",
    price: 65,
    trait: "Ataques rapidíssimos que acumulam Veneno.",
    desc: "Duas presas da Hidra de Lerna, peçonhentas e sedentas.",
    special: {
      name: "Dança das Presas",
      desc: "Sequência de 6 cortes que aplica múltiplas cargas de veneno.",
      cooldown: 3.6,
      kind: "flurry",
      power: 1.0,
    },
  },
  trident_poseidon: {
    id: "trident_poseidon",
    name: "Tridente de Poseidon",
    icon: "trident",
    kind: "melee",
    damage: 26,
    cooldown: 0.75,
    range: 88,
    arc: 42,
    element: "water",
    critBonus: 0,
    knockback: 320,
    combo: false,
    color: "#57c8ff",
    price: 90,
    trait: "Estocada longa e perfurante que empurra e molha.",
    desc: "A arma do senhor dos mares. Onde toca, nascem marés.",
    special: {
      name: "Onda Perfurante",
      desc: "Lança uma onda aquática que atravessa inimigos.",
      cooldown: 4.6,
      kind: "water_wave",
      power: 1.4,
    },
  },
  axe_boreas: {
    id: "axe_boreas",
    name: "Machado de Bóreas",
    icon: "axe",
    kind: "melee",
    damage: 40,
    cooldown: 0.95,
    range: 64,
    arc: 108,
    element: "ice",
    critBonus: 0,
    knockback: 280,
    combo: false,
    color: "#bfeeff",
    price: 95,
    trait: "Pesado. Aplica Lentidão e cargas de Congelamento.",
    desc: "Forjado no gelo do vento norte. Corta até o fôlego.",
    special: {
      name: "Impacto Glacial",
      desc: "Salta e esmaga o chão, congelando inimigos ao redor.",
      cooldown: 5.2,
      kind: "ice_slam",
      power: 1.6,
    },
  },
  scepter_underworld: {
    id: "scepter_underworld",
    name: "Cetro do Submundo",
    icon: "scepter",
    kind: "magic",
    damage: 16,
    cooldown: 0.55,
    range: 640,
    arc: 0,
    element: "shadow",
    critBonus: 0.05,
    knockback: 40,
    combo: false,
    color: "#b98cff",
    projectileSpeed: 460,
    projectileRadius: 9,
    pierce: 1,
    price: 80,
    trait: "Orbes sombrios perfurantes. Rouba parte da vida causada.",
    desc: "Um fragmento do poder de Hades. Sussurros de eras mortas.",
    special: {
      name: "Zona do Túmulo",
      desc: "Abre uma fenda sombria no local da mira que causa dano contínuo.",
      cooldown: 6.5,
      kind: "shadow_zone",
      power: 1.0,
    },
  },
  shield_athena: {
    id: "shield_athena",
    name: "Escudo de Atena",
    icon: "shield",
    kind: "melee",
    damage: 15,
    cooldown: 0.5,
    range: 48,
    arc: 74,
    element: "physical",
    critBonus: 0,
    knockback: 200,
    combo: true,
    color: "#ffe9a8",
    price: 75,
    trait: "Especial: bloqueio frontal que repele e reflete projéteis.",
    desc: "O égide polido da deusa da sabedoria. Defesa que também fere.",
    special: {
      name: "Égide Refletora",
      desc: "Ergue o escudo por 1,3s: imune a dano frontal e reflete projéteis.",
      cooldown: 5.0,
      kind: "block",
      power: 1,
    },
  },
};

export const STARTER_WEAPON = "sword_exile";
export const WEAPON_ORDER = Object.keys(WEAPONS);

// ---------------- Bênçãos (23) ----------------
export const BLESSINGS: Record<string, BlessingDef> = {
  z_wrath: { id: "z_wrath", name: "Ira Celestial", god: "Zeus", icon: "bolt", rarity: "rare", maxRank: 3, desc: (r) => `+${6 * r}% de chance de crítico.` },
  z_discharge: { id: "z_discharge", name: "Descarga Divina", god: "Zeus", icon: "bolt-strike", rarity: "epic", maxRank: 2, desc: (r) => `Críticos invocam um raio extra com ${35 + 20 * r}% do dano.` },
  z_chain: { id: "z_chain", name: "Tempestade Encadeada", god: "Zeus", icon: "chain", rarity: "epic", maxRank: 2, desc: (r) => `Raios saltam para ${r} inimigo(s) próximo(s) causando 50% do dano.` },
  h_forge: { id: "h_forge", name: "Forja Eterna", god: "Hefesto", icon: "anvil", rarity: "common", maxRank: 3, desc: (r) => `+${8 * r}% de dano de todas as armas.` },
  h_ashes: { id: "h_ashes", name: "Cinzas Vivas", god: "Hefesto", icon: "flame", rarity: "rare", maxRank: 2, desc: (r) => `Queimadura dura ${1.5 * r}s a mais e acumula +${2 * r} cargas.` },
  h_explode: { id: "h_explode", name: "Explosão Vulcânica", god: "Hefesto", icon: "explosion", rarity: "legendary", maxRank: 1, desc: () => "Inimigos em chamas explodem ao morrer, causando dano em área." },
  p_tide: { id: "p_tide", name: "Maré Violenta", god: "Poseidon", icon: "wave", rarity: "common", maxRank: 2, desc: (r) => `+${25 * r}% de repulsão (knockback).` },
  p_deep: { id: "p_deep", name: "Águas Profundas", god: "Poseidon", icon: "drop", rarity: "rare", maxRank: 2, desc: (r) => `Molhado dura +${2 * r}s; molhados recebem +${10 * r}% de dano de raio e gelo.` },
  p_fury: { id: "p_fury", name: "Fúria dos Mares", god: "Poseidon", icon: "trident", rarity: "epic", maxRank: 1, desc: () => "A cada 5 acertos, uma onda aquática irrompe ao redor." },
  a_aegis: { id: "a_aegis", name: "Égide Divina", god: "Atena", icon: "aegis", rarity: "rare", maxRank: 3, desc: (r) => `Reduz em ${8 * r}% o dano recebido.` },
  a_protect: { id: "a_protect", name: "Proteção Sagrada", god: "Atena", icon: "shield-holy", rarity: "epic", maxRank: 2, desc: (r) => `Ao sofrer dano, ganha um escudo de ${15 + 15 * r} pontos (recarga 12s).` },
  a_reflect: { id: "a_reflect", name: "Reflexo Celestial", god: "Atena", icon: "reflect", rarity: "legendary", maxRank: 1, desc: () => "Esquivas refletem projéteis inimigos ao seu redor." },
  he_steps: { id: "he_steps", name: "Passos Divinos", god: "Hermes", icon: "wing", rarity: "common", maxRank: 3, desc: (r) => `+${8 * r}% de velocidade de movimento.` },
  he_flee: { id: "he_flee", name: "Fuga Celestial", god: "Hermes", icon: "dash", rarity: "rare", maxRank: 2, desc: (r) => `Recarga da esquiva -${12 * r}%.` },
  he_hands: { id: "he_hands", name: "Mãos Velozes", god: "Hermes", icon: "gauntlet", rarity: "common", maxRank: 3, desc: (r) => `+${8 * r}% de velocidade de ataque.` },
  he_wind: { id: "he_wind", name: "Vento Cortante", god: "Hermes", icon: "wind", rarity: "common", maxRank: 2, desc: (r) => `Projéteis ${15 * r}% mais rápidos e com +${10 * r}% de alcance.` },
  d_winter: { id: "d_winter", name: "Inverno Eterno", god: "Deméter", icon: "snow", rarity: "rare", maxRank: 2, desc: (r) => `Lentidão dura +${r}s e é ${10 * r}% mais intensa.` },
  d_cold: { id: "d_cold", name: "Frio Mortal", god: "Deméter", icon: "snowflake", rarity: "epic", maxRank: 2, desc: (r) => `+${18 * r}% de dano contra inimigos lentos ou congelados.` },
  d_frost: { id: "d_frost", name: "Geada Protetora", god: "Deméter", icon: "frost-nova", rarity: "rare", maxRank: 1, desc: () => "Esquivar libera um pulso gélido que reduz a velocidade de inimigos próximos." },
  af_vital: { id: "af_vital", name: "Vitalidade Divina", god: "Afrodite", icon: "heart", rarity: "common", maxRank: 3, desc: (r) => `+${25 * r} de vida máxima e cura igual ao bônus.` },
  af_touch: { id: "af_touch", name: "Toque da Vida", god: "Afrodite", icon: "heart-cross", rarity: "rare", maxRank: 2, desc: (r) => `Curas e poções recuperam +${35 * r}%.` },
  af_charm: { id: "af_charm", name: "Encanto", god: "Afrodite", icon: "charm", rarity: "epic", maxRank: 1, desc: () => "25% de chance de seus ataques enfraquecerem o inimigo (-15% de dano)." },
  hd_soul: { id: "hd_soul", name: "Devorador de Almas", god: "Hades", icon: "soul", rarity: "rare", maxRank: 2, desc: (r) => `Recupera ${2 + r} de vida ao derrotar um inimigo.` },
  hd_pact: { id: "hd_pact", name: "Pacto Sombrio", god: "Hades", icon: "skull", rarity: "epic", maxRank: 1, desc: () => `+25% de dano quando sua vida estiver abaixo de 35%.` },
  hd_mark: { id: "hd_mark", name: "Marca do Submundo", god: "Hades", icon: "mark", rarity: "rare", maxRank: 2, desc: (r) => `Ataques marcam o alvo: +${8 * r}% de dano recebido por 4s.` },
  ar_wrath: { id: "ar_wrath", name: "Fúria de Ares", god: "Ares", icon: "blade", rarity: "common", maxRank: 3, desc: (r) => `+${10 * r}% de dano corpo a corpo.` },
  ar_blood: { id: "ar_blood", name: "Sede de Sangue", god: "Ares", icon: "blood", rarity: "rare", maxRank: 2, desc: (r) => `Abates concedem +${5 * r}% de dano por 6s (acumula até ${4 + r}).` },
  ap_light: { id: "ap_light", name: "Luz de Apolo", god: "Apolo", icon: "sun", rarity: "epic", maxRank: 2, desc: (r) => `+${12 * r}% de dano contra elites e chefes.` },
};

export const BLESSING_POOL = Object.values(BLESSINGS);

// ---------------- Relíquias (10) ----------------
export const RELICS: Record<string, RelicDef> = {
  titan_heart: { id: "titan_heart", name: "Coração do Titã", icon: "relic-heart", rarity: "common", desc: "+20 de vida máxima.", price: 55 },
  executioner: { id: "executioner", name: "Anel do Carrasco", icon: "relic-ring", rarity: "rare", desc: "+25% de dano contra inimigos com menos de 30% de vida.", price: 70 },
  hermes_sandals: { id: "hermes_sandals", name: "Sandálias de Hermes", icon: "relic-boot", rarity: "rare", desc: "+12% de velocidade de movimento.", price: 65 },
  gorgon_eye: { id: "gorgon_eye", name: "Olho da Górgona", icon: "relic-eye", rarity: "rare", desc: "Seus acertos têm 20% de chance de reduzir a velocidade do inimigo.", price: 68 },
  celestial_shard: { id: "celestial_shard", name: "Fragmento Celestial", icon: "relic-shard", rarity: "epic", desc: "+25% de dano crítico (multiplicador).", price: 85 },
  charon_amulet: { id: "charon_amulet", name: "Amuleto de Caronte", icon: "relic-coin", rarity: "epic", desc: "Preços nas lojas reduzidos em 20%.", price: 90 },
  phoenix_ashes: { id: "phoenix_ashes", name: "Cinzas de Fênix", icon: "relic-feather", rarity: "legendary", desc: "Revive uma vez com 30% da vida máxima.", price: 120 },
  depths_crown: { id: "depths_crown", name: "Coroa das Profundezas", icon: "relic-crown", rarity: "epic", desc: "+25% de dano quando a vida está abaixo de 40%.", price: 88 },
  minotaur_horn: { id: "minotaur_horn", name: "Chifre do Minotauro", icon: "relic-horn", rarity: "rare", desc: "+15 de vida máxima e +8% de repulsão.", price: 60 },
  medusa_scale: { id: "medusa_scale", name: "Escama de Medusa", icon: "relic-scale", rarity: "epic", desc: "+10 de armadura e +25% de resistência a veneno.", price: 82 },
};

export const RELIC_POOL = Object.values(RELICS);

// ---------------- Habilidades divinas (5) ----------------
export const DIVINES: Record<string, DivineDef> = {
  prometheus_flame: {
    id: "prometheus_flame",
    name: "Chama de Prometeu",
    icon: "divine-flame",
    desc: "A última chama não corrompida: explosão de fogo ao redor que causa dano e queima.",
    cooldown: 8,
    price: 0,
    color: "#ff9a3d",
  },
  zeus_judgment: {
    id: "zeus_judgment",
    name: "Julgamento Celestial",
    icon: "divine-bolt",
    desc: "Convoca uma chuva de raios na área da mira.",
    cooldown: 15,
    price: 100,
    color: "#8fd8ff",
  },
  heph_wrath: {
    id: "heph_wrath",
    name: "Ira de Hefesto",
    icon: "divine-forge",
    desc: "Detona uma explosão vulcânica ao redor do guerreiro.",
    cooldown: 16,
    price: 95,
    color: "#ff6a2b",
  },
  athena_aegis: {
    id: "athena_aegis",
    name: "Égide de Atena",
    icon: "divine-aegis",
    desc: "Concede um escudo sagrado de 65 pontos por 4s e repele inimigos.",
    cooldown: 18,
    price: 95,
    color: "#ffe9a8",
  },
  demeter_prison: {
    id: "demeter_prison",
    name: "Prisão Glacial",
    icon: "divine-frost",
    desc: "Ergue uma prisão de gelo: congela inimigos comuns e retarda chefes.",
    cooldown: 16,
    price: 95,
    color: "#bfeeff",
  },
};

// ---------------- Inimigos (12 arquétipos) ----------------
export const ENEMIES: Record<string, EnemyDef> = {
  skel_warrior: { id: "skel_warrior", name: "Esqueleto Guerreiro", sprite: "skeleton", kind: "melee", hp: 44, speed: 96, damage: 12, radius: 13, range: 36, attackCd: 1.5, windup: 0.42, element: "physical", coinMin: 2, coinMax: 5, theme: "tartarus", desc: "Restos animados pelo fogo corrompido do Tártaro." },
  skel_archer: { id: "skel_archer", name: "Esqueleto Arqueiro", sprite: "skeleton_archer", kind: "ranged", hp: 30, speed: 82, damage: 10, radius: 12, range: 380, attackCd: 2.1, windup: 0.5, element: "physical", coinMin: 2, coinMax: 5, theme: "tartarus", desc: "Flechas enferrujadas ainda encontram alvos." },
  ash_demon: { id: "ash_demon", name: "Demônio das Cinzas", sprite: "imp", kind: "ranged_fire", hp: 58, speed: 74, damage: 14, radius: 15, range: 320, attackCd: 2.3, windup: 0.55, element: "fire", coinMin: 3, coinMax: 7, theme: "tartarus", desc: "Cospe brasas das fornalhas esquecidas." },
  bronze_soldier: { id: "bronze_soldier", name: "Soldado de Bronze", sprite: "bronze", kind: "shield", hp: 92, speed: 74, damage: 16, radius: 15, range: 38, attackCd: 1.9, windup: 0.5, element: "physical", coinMin: 4, coinMax: 8, theme: "crete", desc: "Autômato de bronze com escudo e lança." },
  satyr: { id: "satyr", name: "Sátiro", sprite: "satyr", kind: "fast_combo", hp: 50, speed: 152, damage: 9, radius: 13, range: 34, attackCd: 1.15, windup: 0.26, element: "physical", coinMin: 3, coinMax: 7, theme: "crete", desc: "Rápido, selvagem e dono de combos imprevisíveis." },
  stone_guardian: { id: "stone_guardian", name: "Guardião de Pedra", sprite: "guardian", kind: "slam", hp: 175, speed: 48, damage: 24, radius: 20, range: 56, attackCd: 2.7, windup: 0.78, element: "physical", coinMin: 6, coinMax: 12, theme: "crete", desc: "Uma estátua que jamais deveria ter despertado." },
  poison_snake: { id: "poison_snake", name: "Serpente Venenosa", sprite: "snake", kind: "fast_melee", hp: 42, speed: 138, damage: 11, radius: 12, range: 32, attackCd: 1.0, windup: 0.28, element: "poison", coinMin: 3, coinMax: 6, theme: "sanctuary", desc: "Rasteja entre as raízes do santuário profanado." },
  lesser_gorgon: { id: "lesser_gorgon", name: "Górgona Menor", sprite: "gorgon", kind: "caster", hp: 74, speed: 66, damage: 13, radius: 15, range: 340, attackCd: 2.4, windup: 0.6, element: "poison", coinMin: 5, coinMax: 9, theme: "sanctuary", desc: "Seu olhar ainda não petrifica, mas seu veneno mata." },
  petrified_sentinel: { id: "petrified_sentinel", name: "Sentinela Petrificada", sprite: "sentinel", kind: "heavy", hp: 200, speed: 56, damage: 22, radius: 19, range: 52, attackCd: 2.3, windup: 0.7, element: "physical", coinMin: 6, coinMax: 11, theme: "sanctuary", desc: "Uma guerreira transformada em pedra e ódio." },
  celestial_hoplite: { id: "celestial_hoplite", name: "Hoplita Celestial", sprite: "hoplite", kind: "spear", hp: 115, speed: 98, damage: 18, radius: 15, range: 60, attackCd: 1.5, windup: 0.42, element: "lightning", coinMin: 6, coinMax: 11, theme: "olympus", desc: "Lança eletrificada e disciplina divina corrompida." },
  storm_priest: { id: "storm_priest", name: "Sacerdote da Tempestade", sprite: "priest", kind: "caster_lightning", hp: 84, speed: 72, damage: 15, radius: 15, range: 360, attackCd: 2.0, windup: 0.55, element: "lightning", coinMin: 6, coinMax: 12, theme: "olympus", desc: "Canaliza a fúria de um Zeus enlouquecido." },
  fallen_angel: { id: "fallen_angel", name: "Anjo Corrompido", sprite: "angel", kind: "charger", hp: 100, speed: 122, damage: 17, radius: 14, range: 42, attackCd: 1.9, windup: 0.5, element: "shadow", coinMin: 7, coinMax: 12, theme: "olympus", desc: "Asas negras que um dia foram de luz." },
};

export const ENEMY_BY_THEME: Record<string, string[]> = {
  tartarus: ["skel_warrior", "skel_archer", "ash_demon", "skel_warrior", "skel_archer"],
  crete: ["bronze_soldier", "satyr", "stone_guardian", "bronze_soldier", "satyr"],
  sanctuary: ["poison_snake", "lesser_gorgon", "petrified_sentinel", "poison_snake", "lesser_gorgon"],
  olympus: ["celestial_hoplite", "storm_priest", "fallen_angel", "celestial_hoplite", "fallen_angel"],
};

// ---------------- Chefes (4) ----------------
export const BOSSES: Record<string, BossDef> = {
  cerberus: {
    id: "cerberus",
    name: "Cérbero",
    title: "Guardião do Tártaro",
    sprite: "boss_cerberus",
    hp: 720,
    radius: 46,
    damage: 16,
    chapter: 0,
    intro: "Três cabeças. Três fomes. Nenhuma passagem.",
    theme: "tartarus",
  },
  minotaur: {
    id: "minotaur",
    name: "Minotauro",
    title: "Senhor do Labirinto",
    sprite: "boss_minotaur",
    hp: 1120,
    radius: 42,
    damage: 20,
    chapter: 1,
    intro: "O machado corta o ar antes de cortar a carne.",
    theme: "crete",
  },
  medusa: {
    id: "medusa",
    name: "Medusa",
    title: "A Rainha Petrificada",
    sprite: "boss_medusa",
    hp: 1500,
    radius: 38,
    damage: 18,
    chapter: 2,
    intro: "Não olhe. Não pare. Não respire fundo.",
    theme: "sanctuary",
  },
  zeus: {
    id: "zeus",
    name: "Zeus",
    title: "O Deus Caído",
    sprite: "boss_zeus",
    hp: 2200,
    radius: 48,
    damage: 22,
    chapter: 3,
    intro: "O pai dos deuses partiu o céu — e o mundo junto.",
    theme: "olympus",
  },
};

// ---------------- Estrutura da campanha (16 nós + santuário) ----------------
export const NODES: NodeDef[] = [
  { index: 0, chapter: 0, kind: "phase", id: "tartarus_1", region: "Capítulo I — Tártaro", name: "Prisões dos Condenados", subtitle: "Fase 1 de 2", desc: "Correntes e gemidos ecoam entre rochas vulcânicas. A última chama guia seus passos.", theme: "tartarus" },
  { index: 1, chapter: 0, kind: "shop", id: "shop_1", region: "Capítulo I — Tártaro", name: "Refúgio de Caronte", subtitle: "Loja do mercador", desc: "Um barqueiro que vende mais do que travessias. Ouro aqui compra sobrevida.", theme: "tartarus" },
  { index: 2, chapter: 0, kind: "phase", id: "tartarus_2", region: "Capítulo I — Tártaro", name: "Fornalhas Infernais", subtitle: "Fase 2 de 2", desc: "O ar queima. Rachaduras de lava desenham o caminho até o guardião.", theme: "tartarus" },
  { index: 3, chapter: 0, kind: "boss", id: "boss_cerberus", region: "Capítulo I — Tártaro", name: "Cérbero, Guardião do Tártaro", subtitle: "CHEFE", desc: "As correntes quebradas anunciam: o cão de três cabeças está solto.", theme: "tartarus", boss: "cerberus" },

  { index: 4, chapter: 1, kind: "phase", id: "crete_1", region: "Capítulo II — Labirinto de Creta", name: "Corredores dos Perdidos", subtitle: "Fase 1 de 2", desc: "Colunas gregas e bronze antigo. Os que se perderam aqui ainda caminham.", theme: "crete" },
  { index: 5, chapter: 1, kind: "shop", id: "shop_2", region: "Capítulo II — Labirinto de Creta", name: "Entreposto de Caronte", subtitle: "Loja do mercador", desc: "Entre estátuas e mosaicos, Caronte organiza relíquias roubadas dos deuses.", theme: "crete" },
  { index: 6, chapter: 1, kind: "phase", id: "crete_2", region: "Capítulo II — Labirinto de Creta", name: "Salão dos Sacrifícios", subtitle: "Fase 2 de 2", desc: "O cheiro de incenso e sangue se mistura. O machado do Minotauro espera.", theme: "crete" },
  { index: 7, chapter: 1, kind: "boss", id: "boss_minotaur", region: "Capítulo II — Labirinto de Creta", name: "Minotauro, Senhor do Labirinto", subtitle: "CHEFE", desc: "Pilares se erguem na arena. Use a fúria da besta contra as colunas.", theme: "crete", boss: "minotaur" },

  { index: 8, chapter: 2, kind: "phase", id: "sanc_1", region: "Capítulo III — Santuário Profanado", name: "Jardins Petrificados", subtitle: "Fase 1 de 2", desc: "Vegetação venenosa avança sobre mármore. Estátuas observam com olhos que se mexem.", theme: "sanctuary" },
  { index: 9, chapter: 2, kind: "shop", id: "shop_3", region: "Capítulo III — Santuário Profanado", name: "Altar do Mercador", subtitle: "Loja do mercador", desc: "Caronte acendeu velas esverdeadas. Até ele respeita o silêncio do templo.", theme: "sanctuary" },
  { index: 10, chapter: 2, kind: "phase", id: "sanc_2", region: "Capítulo III — Santuário Profanado", name: "Templo das Serpentes", subtitle: "Fase 2 de 2", desc: "Sussurros sibilantes preenchem o ar. O olhar da rainha transforma carne em pedra.", theme: "sanctuary" },
  { index: 11, chapter: 2, kind: "boss", id: "boss_medusa", region: "Capítulo III — Santuário Profanado", name: "Medusa, a Rainha Petrificada", subtitle: "CHEFE", desc: "Serpentes coroam sua cabeça. Proteja-se atrás dos pilares quando o brilho crescer.", theme: "sanctuary", boss: "medusa" },

  { index: 12, chapter: 3, kind: "phase", id: "oly_1", region: "Capítulo IV — Olimpo Corrompido", name: "Portões Celestiais", subtitle: "Fase 1 de 2", desc: "Mármore branco rachado sob nuvens de tempestade. O Olimpo não recebe mais mortais.", theme: "olympus" },
  { index: 13, chapter: 3, kind: "shop", id: "shop_4", region: "Capítulo IV — Olimpo Corrompido", name: "Último Refúgio", subtitle: "Loja do mercador", desc: "Uma tenda dourada escondida entre ruínas. Tudo o que resta antes do trono.", theme: "olympus" },
  { index: 14, chapter: 3, kind: "phase", id: "oly_2", region: "Capítulo IV — Olimpo Corrompido", name: "Palácio dos Deuses", subtitle: "Fase 2 de 2", desc: "Raios rasgam as colunas douradas. No fim do salão, um trono vazio e um deus enlouquecido.", theme: "olympus" },
  { index: 15, chapter: 3, kind: "boss", id: "boss_zeus", region: "Capítulo IV — Olimpo Corrompido", name: "Zeus, o Deus Caído", subtitle: "CHEFE FINAL", desc: "Três fases de fúria divina. O destino de humanos e deuses será decidido aqui.", theme: "olympus", boss: "zeus" },
];

export const TOTAL_NODES = NODES.length;

export function nodeByIndex(i: number): NodeDef {
  return NODES[Math.max(0, Math.min(NODES.length - 1, i))];
}

// ---------------- Temas ----------------
export interface ThemePalette {
  sky: string;
  floorA: string;
  floorB: string;
  floorLine: string;
  wall: string;
  wallDark: string;
  wallTop: string;
  accent: string;
  accent2: string;
  fog: string;
  light: string;
  ambientParticle: "ash" | "dust" | "spore" | "spark";
  hazard: "lava" | "spikes" | "poison" | "stormfloor";
  hazardElement: "fire" | "physical" | "poison" | "lightning";
  torch: string;
}

export const THEMES: Record<string, ThemePalette> = {
  tartarus: {
    sky: "#160a0c",
    floorA: "#2b1a18",
    floorB: "#241413",
    floorLine: "#3d2420",
    wall: "#3a211d",
    wallDark: "#1c0f0e",
    wallTop: "#5a332a",
    accent: "#ff7a2f",
    accent2: "#d8b25a",
    fog: "rgba(120,30,10,0.10)",
    light: "#ff9a4d",
    ambientParticle: "ash",
    hazard: "lava",
    hazardElement: "fire",
    torch: "#ff8a3d",
  },
  crete: {
    sky: "#1a140c",
    floorA: "#4a3c26",
    floorB: "#41341f",
    floorLine: "#5e4d2f",
    wall: "#6b5736",
    wallDark: "#332817",
    wallTop: "#8a7347",
    accent: "#d8a94e",
    accent2: "#c98a3a",
    fog: "rgba(190,150,80,0.08)",
    light: "#ffd98a",
    ambientParticle: "dust",
    hazard: "spikes",
    hazardElement: "physical",
    torch: "#ffc46b",
  },
  sanctuary: {
    sky: "#0a1612",
    floorA: "#22302a",
    floorB: "#1d2a25",
    floorLine: "#31463c",
    wall: "#2f4a3e",
    wallDark: "#14201b",
    wallTop: "#466b59",
    accent: "#4fe3a1",
    accent2: "#b07dff",
    fog: "rgba(60,200,140,0.09)",
    light: "#7dffc4",
    ambientParticle: "spore",
    hazard: "poison",
    hazardElement: "poison",
    torch: "#7dffb0",
  },
  olympus: {
    sky: "#0b0e1e",
    floorA: "#3a3f55",
    floorB: "#33384d",
    floorLine: "#4d5470",
    wall: "#8b93b8",
    wallDark: "#3a3f5e",
    wallTop: "#c9d2f5",
    accent: "#ffd75e",
    accent2: "#7fb2ff",
    fog: "rgba(90,120,255,0.10)",
    light: "#ffe9a8",
    ambientParticle: "spark",
    hazard: "stormfloor",
    hazardElement: "lightning",
    torch: "#ffe9a8",
  },
};

// ---------------- Progressão permanente ----------------
export const PERM_UPGRADE_DEFS: { key: keyof PermUpgrades; name: string; desc: (lv: number) => string; max: number; cost: (lv: number) => number; icon: string }[] = [
  { key: "vitality", name: "Vigor da Chama", desc: (lv) => `+${lv * 15} de vida máxima inicial.`, max: 5, cost: (lv) => 40 + lv * 35, icon: "perm-heart" },
  { key: "might", name: "Poder de Prometeu", desc: (lv) => `+${lv * 6}% de dano inicial.`, max: 5, cost: (lv) => 45 + lv * 40, icon: "perm-sword" },
  { key: "pots", name: "Alquimia da Chama", desc: (lv) => `+${lv} poção(ões) máxima(s).`, max: 2, cost: (lv) => 70 + lv * 60, icon: "perm-potion" },
  { key: "crit", name: "Olhar de Ártemis", desc: (lv) => `+${lv * 3}% de crítico inicial.`, max: 5, cost: (lv) => 50 + lv * 38, icon: "perm-eye" },
  { key: "gold", name: "Favor de Plutão", desc: (lv) => `+${lv * 15} de ouro inicial.`, max: 5, cost: (lv) => 35 + lv * 30, icon: "perm-coin" },
];

// ---------------- Save ----------------
export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    essence: 0,
    perm: { ...DEFAULT_PERM },
    unlockedWeapons: [STARTER_WEAPON],
    loadout: [STARTER_WEAPON, STARTER_WEAPON],
    best: { time: 0, chapter: -1, bosses: 0 },
    stats: { runs: 0, victories: 0, kills: 0, deaths: 0 },
    run: null,
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = defaultSave();
    const merged: SaveData = {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      perm: { ...base.perm, ...(parsed.perm || {}) },
      best: { ...base.best, ...(parsed.best || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      unlockedWeapons:
        Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
          ? Array.from(new Set([STARTER_WEAPON, ...parsed.unlockedWeapons.filter((w) => WEAPONS[w])]))
          : [STARTER_WEAPON],
      loadout: normalizeLoadout(parsed.loadout, parsed.unlockedWeapons),
      run: parsed.run && parsed.run.version === SAVE_VERSION ? (parsed.run as SaveData["run"]) : null,
    };
    return merged;
  } catch (e) {
    console.warn("Save corrompido, usando padrão.", e);
    return defaultSave();
  }
}

function normalizeLoadout(l: unknown, unlocked?: string[]): [string, string] {
  const avail = new Set([STARTER_WEAPON, ...(unlocked || [])]);
  if (Array.isArray(l) && l.length === 2) {
    const a = WEAPONS[l[0] as string] && avail.has(l[0] as string) ? (l[0] as string) : STARTER_WEAPON;
    const b = WEAPONS[l[1] as string] && avail.has(l[1] as string) ? (l[1] as string) : a;
    return [a, b];
  }
  return [STARTER_WEAPON, STARTER_WEAPON];
}

export function persistSave(data: SaveData): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.warn("Não foi possível salvar.", e);
    return false;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* noop */
  }
}

// ---------------- Economia / raridade ----------------
export const RARITY_ORDER: Record<string, number> = { common: 0, rare: 1, epic: 2, legendary: 3 };
export const RARITY_LABEL: Record<string, string> = {
  common: "Comum",
  rare: "Rara",
  epic: "Épica",
  legendary: "Lendária",
};

export function rarityFromRoll(rng: Rng, luck = 0): "common" | "rare" | "epic" | "legendary" {
  const r = rng.next() - luck;
  if (r < 0.04) return "legendary";
  if (r < 0.16) return "epic";
  if (r < 0.42) return "rare";
  return "common";
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}

export function dist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
