// ============================================================
// OLYMPUS — Motor: loop, estado global, entrada, câmera, save,
// snapshots de UI e fluxo de cenas. Lógica de gameplay em gameplay.ts
// e worldstep.ts; render em render.ts.
// ============================================================
import { AudioMan } from "./audio";
import { NODES, Rng, SAVE_VERSION, loadSave, persistSave, nodeByIndex } from "./data";
import { Renderer } from "./render";
import {
  buildSnapshot,
  continueFromSave,
  enterSanctuary,
  startFreshRun,
} from "./gameplay";
import { stepGame } from "./worldstep";
import type {
  DeathStats,
  GameSettings,
  Level,
  OverlayId,
  Player,
  RewardChoice,
  SaveData,
  ShopItem,
  Toast,
  UISnapshot,
  VictoryStats,
  BossDef,
  Rarity,
} from "./types";

export interface RunRuntime {
  seed: number;
  node: number;
  hp: number;
  bonusMaxHp: number;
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
  damage: number;
  bosses: string[];
  potionsUsed: number;
}

export interface TransitionState {
  active: boolean;
  t: number;
  step: number;
  node: number;
  label: string;
  sub: string;
  toSanctuary?: boolean;
}

type Listener = () => void;

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  renderer: Renderer;
  audio = new AudioMan();
  save: SaveData;

  // dimensões CSS / device
  cssW = 1280;
  cssH = 720;
  dpr = 1;

  // loop
  raf = 0;
  last = 0;
  destroyed = false;
  time = 0;
  fps = 60;
  private fpsFrames = 0;
  private fpsT = 0;
  private uiAcc = 0;

  // entrada
  keys = new Set<string>();
  mouse = { sx: 640, sy: 360, wx: 640, wy: 360, left: false, right: false };
  touch = { moveX: 0, moveY: 0, active: false };
  gpPrev: boolean[] = [];

  // cena / fluxo
  scene: "menu" | "sanctuary" | "node" = "menu";
  overlay: OverlayId = null;
  level: Level | null = null;
  nodeIndex = -1;
  transition: TransitionState | null = null;
  dialog: { title: string; body: string; speaker: string } | null = null;
  sanctuaryTab: "altar" | "rack" = "altar";
  confirmReset = false;

  // mundo
  player: Player;
  enemies: import("./types").Enemy[] = [];
  projectiles: import("./types").Projectile[] = [];
  zones: import("./types").HitZone[] = [];
  telegraphs: import("./types").Telegraph[] = [];
  particles: import("./types").Particle[] = [];
  texts: import("./types").FloatText[] = [];
  pickups: import("./types").Pickup[] = [];
  fields: { x: number; y: number; w: number; h: number; r: number; life: number; maxLife: number; tick: number; element: string; dmg: number; team: string; color: string }[] = [];
  timers: { t: number; fn: () => void }[] = [];
  toasts: Toast[] = [];

  cam = { x: 0, y: 0, zoom: 1, shake: 0, shakeT: 0, shakeMag: 0 };
  hitstop = 0;

  run: RunRuntime | null = null;
  runTime = 0;
  runEssence = 0;
  runSeed = 1;
  rng: Rng = new Rng((Date.now() & 0xffffffff) >>> 0);
  nextUid = 1;

  // chefes / UI de fluxo
  bossIntro: { def: BossDef; t: number } | null = null;
  bossBanner: { name: string; title: string; t: number; max: number } | null = null;
  rewardChoices: RewardChoice[] | null = null;
  rewardTitle = "Escolha uma bênção";
  rewardCb: (() => void) | null = null;
  shopItems: ShopItem[] | null = null;
  shopNode = -1;
  deathStats: DeathStats | null = null;
  victoryStats: VictoryStats | null = null;
  storyShown = false;

  ui: UISnapshot;
  private listeners = new Set<Listener>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D indisponível");
    this.ctx = ctx;
    this.save = loadSave();
    this.audio.setVolumes(this.save.settings.music, this.save.settings.sfx);
    this.player = this.blankPlayer();
    this.ui = buildSnapshot(this);
    this.renderer = new Renderer(this);
    this.resize();
    this.bindEvents();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    this.audio.setMode("menu");
  }

  private blankPlayer(): Player {
    return {
      x: 640, y: 400, vx: 0, vy: 0, r: 13, hp: 100, maxHp: 100, facing: -Math.PI / 2,
      moveAngle: 0, moving: false, walkT: 0, aimX: 640, aimY: 300,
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
  }

  uid(): number {
    return this.nextUid++;
  }

  // ---------------- pub/sub ----------------
  subscribe = (fn: Listener): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getUI = (): UISnapshot => this.ui;
  emit = (): void => {
    this.ui = buildSnapshot(this);
    this.listeners.forEach((l) => l());
  };

  persist(): void {
    persistSave(this.save);
  }

  addToast(text: string, sub?: string, color?: string): void {
    const t: Toast = { id: this.uid(), text, sub, t: 3, color };
    this.toasts.push(t);
    if (this.toasts.length > 4) this.toasts.shift();
    this.emit();
  }

  addShake(mag: number, dur = 0.22): void {
    if (!this.save.settings.shake) return;
    this.cam.shakeMag = Math.max(this.cam.shakeMag, mag);
    this.cam.shakeT = Math.max(this.cam.shakeT, dur);
  }

  // ---------------- eventos ----------------
  private bindEvents(): void {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("resize", this.onResize);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onVis);
    this.canvas.addEventListener("mousemove", this.onMouseMove);
    this.canvas.addEventListener("mousedown", this.onMouseDown);
    window.addEventListener("mouseup", this.onMouseUp);
    this.canvas.addEventListener("contextmenu", this.onContext);
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onVis);
    this.canvas.removeEventListener("mousemove", this.onMouseMove);
    this.canvas.removeEventListener("mousedown", this.onMouseDown);
    window.removeEventListener("mouseup", this.onMouseUp);
    this.canvas.removeEventListener("contextmenu", this.onContext);
    this.audio.dispose();
  }

  private onContext = (e: Event): void => e.preventDefault();

  private onResize = (): void => this.resize();

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(320, rect.width || window.innerWidth);
    this.cssH = Math.max(240, rect.height || window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
  }

  private onBlur = (): void => {
    this.keys.clear();
    this.mouse.left = false;
    this.mouse.right = false;
    this.touch.active = false;
    this.touch.moveX = 0;
    this.touch.moveY = 0;
  };

  private onVis = (): void => {
    if (document.hidden) {
      this.onBlur();
      if (this.scene === "node" && this.overlay === null && !this.transition?.active) {
        this.setOverlay("pause");
      }
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.sx = e.clientX - rect.left;
    this.mouse.sy = e.clientY - rect.top;
  };

  private onMouseDown = (e: MouseEvent): void => {
    this.audio.ensure();
    if (this.overlay !== null || this.transition?.active) return;
    if (this.scene === "menu") return;
    if (e.button === 0) {
      this.mouse.left = true;
      import("./gameplay").then((m) => m.playerAttack(this, false));
    } else if (e.button === 2) {
      this.mouse.right = true;
      import("./gameplay").then((m) => m.playerAttack(this, true));
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouse.left = false;
    if (e.button === 2) this.mouse.right = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (["Space", "Tab", "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "KeyR", "KeyF", "KeyI", "KeyM", "KeyJ", "KeyK", "F3"].includes(code)) {
      e.preventDefault();
    }
    if (code === "F3") {
      this.toggleDebug();
      return;
    }
    this.audio.ensure();
    if (e.repeat) {
      this.keys.add(code);
      return;
    }
    this.keys.add(code);

    // Navegação de overlays
    if (code === "Escape" || code === "KeyP") {
      this.handleEscape();
      return;
    }
    if (code === "Tab" || code === "KeyI") {
      if (this.overlay === null) this.setOverlay("inventory");
      else if (this.overlay === "inventory") this.setOverlay(null);
      return;
    }
    if (code === "KeyM") {
      if (this.overlay === null) this.setOverlay("map");
      else if (this.overlay === "map") this.setOverlay(null);
      return;
    }
    if (this.overlay !== null || this.transition?.active || this.scene === "menu") return;

    switch (code) {
      case "KeyE":
      case "Enter":
        import("./gameplay").then((m) => m.doInteract(this));
        break;
      case "KeyQ":
        import("./gameplay").then((m) => m.swapWeapon(this));
        break;
      case "KeyR":
        import("./gameplay").then((m) => m.playerPotion(this));
        break;
      case "KeyF":
        import("./gameplay").then((m) => m.playerDivine(this));
        break;
      case "Space":
        import("./gameplay").then((m) => m.playerDodge(this));
        break;
      case "KeyJ":
        import("./gameplay").then((m) => m.playerAttack(this, false));
        break;
      case "KeyK":
        import("./gameplay").then((m) => m.playerAttack(this, true));
        break;
      default:
        break;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  // ---------------- ações públicas da UI ----------------
  startNewGame = (): void => {
    this.audio.ensure();
    this.audio.sfx("ui_click");
    enterSanctuary(this, true);
  };

  continueGame = (): void => {
    this.audio.ensure();
    this.audio.sfx("ui_click");
    continueFromSave(this);
  };

  toMenu = (): void => {
    this.audio.sfx("ui_click");
    this.scene = "menu";
    this.overlay = null;
    this.level = null;
    this.run = null;
    this.enemies = [];
    this.projectiles = [];
    this.zones = [];
    this.telegraphs = [];
    this.particles = [];
    this.texts = [];
    this.pickups = [];
    this.fields = [];
    this.timers = [];
    this.bossIntro = null;
    this.bossBanner = null;
    this.rewardChoices = null;
    this.shopItems = null;
    this.deathStats = null;
    this.victoryStats = null;
    this.audio.setMode("menu");
    this.emit();
  };

  handleEscape(): void {
    if (this.transition?.active) return;
    const closable: OverlayId[] = ["pause", "inventory", "map", "settings", "controls", "shop", "sanctuary", "dialog"];
    if (this.overlay && closable.includes(this.overlay)) {
      this.audio.sfx("ui_click");
      this.setOverlay(null);
      return;
    }
    if (this.overlay === null && this.scene !== "menu") {
      this.audio.sfx("ui_click");
      this.setOverlay("pause");
    }
  }

  setOverlay = (o: OverlayId): void => {
    this.overlay = o;
    this.mouse.left = false;
    this.mouse.right = false;
    this.keys.clear();
    this.emit();
  };

  openSettings = (): void => {
    this.audio.sfx("ui_click");
    this.confirmReset = false;
    this.setOverlay("settings");
  };
  openControls = (): void => {
    this.audio.sfx("ui_click");
    this.setOverlay("controls");
  };

  updateSetting = <K extends keyof GameSettings>(key: K, value: GameSettings[K]): void => {
    (this.save.settings as unknown as Record<string, unknown>)[key as string] = value;
    this.audio.setVolumes(this.save.settings.music, this.save.settings.sfx);
    this.persist();
    this.emit();
  };

  toggleDebug = (): void => {
    this.save.settings.debug = !this.save.settings.debug;
    this.persist();
    this.emit();
  };

  requestResetSave = (): void => {
    if (!this.confirmReset) {
      this.confirmReset = true;
      this.emit();
      return;
    }
    try {
      localStorage.removeItem("olympus_fall_gods_save_v1");
    } catch {
      /* noop */
    }
    this.save = loadSave();
    this.confirmReset = false;
    this.run = null;
    this.toMenu();
  };

  chooseReward = (index: number): void => {
    import("./gameplay").then((m) => m.applyRewardChoice(this, index));
  };

  buyShop = (index: number): void => {
    import("./gameplay").then((m) => m.buyShopItem(this, index));
  };

  sanctuaryUpgrade = (key: string): void => {
    import("./gameplay").then((m) => m.buyPermUpgrade(this, key as keyof SaveData["perm"]));
  };

  selectLoadout = (slot: 0 | 1, weaponId: string): void => {
    import("./gameplay").then((m) => m.setLoadoutWeapon(this, slot, weaponId));
  };

  setTouchMove = (x: number, y: number): void => {
    this.touch.moveX = x;
    this.touch.moveY = y;
    this.touch.active = x !== 0 || y !== 0;
  };

  touchAction = (action: "attack" | "special" | "dodge" | "interact" | "potion" | "divine"): void => {
    this.audio.ensure();
    import("./gameplay").then((m) => {
      if (action === "attack") m.playerAttack(this, false);
      else if (action === "special") m.playerAttack(this, true);
      else if (action === "dodge") m.playerDodge(this);
      else if (action === "interact") m.doInteract(this);
      else if (action === "potion") m.playerPotion(this);
      else if (action === "divine") m.playerDivine(this);
    });
  };

  // ---------------- transições de cena ----------------
  startCampaign = (): void => {
    startFreshRun(this);
  };

  travelToNode = (nodeIndex: number): void => {
    const node = nodeByIndex(nodeIndex);
    this.transition = {
      active: true,
      t: 0,
      step: 0,
      node: nodeIndex,
      label: node.region,
      sub: `${node.name} — ${node.subtitle}`,
    };
    this.setOverlay(null);
  };

  gotoSanctuary = (): void => {
    this.transition = { active: true, t: 0, step: 0, node: -1, label: "Santuário da Última Chama", sub: "A chama reconstrói o guerreiro", toSanctuary: true };
    this.setOverlay(null);
  };

  // ---------------- loop principal ----------------
  private loop = (ts: number): void => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.loop);
    let dt = (ts - this.last) / 1000;
    this.last = ts;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(0.05, dt); // proteção contra saltos de aba

    this.time += dt;
    this.fpsFrames++;
    this.fpsT += dt;
    if (this.fpsT >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsT);
      this.fpsFrames = 0;
      this.fpsT = 0;
    }

    this.update(dt);
    this.renderer.render();

    this.uiAcc += dt;
    if (this.uiAcc >= 0.08) {
      this.uiAcc = 0;
      this.emit();
    }
  };

  private update(dt: number): void {
    // timers de toast sempre
    for (const t of this.toasts) t.t -= dt;
    this.toasts = this.toasts.filter((t) => t.t > 0);

    // transição de cena (controla build no meio do fade)
    if (this.transition?.active) {
      const tr = this.transition;
      tr.t += dt;
      if (tr.step === 0 && tr.t >= 0.42) {
        tr.step = 1;
        if (tr.toSanctuary) {
          enterSanctuary(this, false);
        } else {
          const idx = tr.node;
          this.nodeIndex = idx;
          const node = NODES[idx];
          import("./world").then((w) => {
            this.level = w.buildLevelForNode(node, this.runSeed || this.run?.seed || 1);
            this.afterNodeBuilt(idx);
          });
        }
      }
      if (tr.t >= 0.95) {
        this.transition = null;
      }
      // durante transição ainda atualiza partículas leves
      stepGame(this, Math.min(dt, 0.016), true);
      this.updateCamera(dt);
      return;
    }

    if (this.scene === "menu") {
      this.menuT += dt;
      this.updateCamera(dt);
      return;
    }

    // hitstop (congela simulação, mas não render)
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      stepGame(this, 0, false);
      this.updateCamera(dt);
      return;
    }

    const frozen = this.overlay !== null;
    stepGame(this, frozen ? 0 : dt, false);
    if (!frozen) this.runTime += dt;
    this.updateCamera(dt);

    // banner de chefe
    if (this.bossBanner) {
      this.bossBanner.t -= dt;
      if (this.bossBanner.t <= 0) this.bossBanner = null;
    }
  }

  menuT = 0;

  afterNodeBuilt(idx: number): void {
    // chamado após build do nível durante transição
    import("./gameplay").then((m) => m.onNodeEntered(this, idx));
  }

  updateCamera(dt: number): void {
    const p = this.player;
    const zoomTarget = this.scene === "sanctuary" ? Math.max(.7, Math.min(this.cssW / 896, this.cssH / 620)) : Math.max(0.62, Math.min(1.12, Math.min(this.cssW / 1280, this.cssH / 720) * 1.05));
    this.cam.zoom += (zoomTarget - this.cam.zoom) * Math.min(1, dt * 6);
    const z = this.cam.zoom;
    const viewW = this.cssW / z;
    const viewH = this.cssH / z;
    let targetX = p.x - viewW / 2;
    let targetY = p.y - viewH / 2 - 10;
    const lw = this.level ? this.level.wTiles * this.level.tile : viewW;
    const lh = this.level ? this.level.hTiles * this.level.tile : viewH;
    if (lw <= viewW) targetX = (lw - viewW) / 2;
    else targetX = Math.max(0, Math.min(lw - viewW, targetX));
    if (lh <= viewH) targetY = (lh - viewH) / 2;
    else targetY = Math.max(0, Math.min(lh - viewH, targetY));
    const k = 1 - Math.pow(0.001, dt); // interp independent de fps
    this.cam.x += (targetX - this.cam.x) * k;
    this.cam.y += (targetY - this.cam.y) * k;
    if (this.cam.shakeT > 0) {
      this.cam.shakeT -= dt;
      const m = this.cam.shakeMag * Math.max(0, this.cam.shakeT / 0.22);
      this.cam.shake = m;
      if (this.cam.shakeT <= 0) this.cam.shakeMag = 0;
    } else {
      this.cam.shake = 0;
    }
    // converte mouse para mundo (gamepad com mira no analógico sobrescreve temporariamente)
    if ((this as unknown as { padAim?: number }).padAim && (this as unknown as { padAim: number }).padAim > 0) {
      (this as unknown as { padAim: number }).padAim -= dt;
    } else {
      this.mouse.wx = this.mouse.sx / z + this.cam.x;
      this.mouse.wy = this.mouse.sy / z + this.cam.y;
    }
  }
}

// Re-export de tipos usados no snapshot
export type { Rarity };
export { SAVE_VERSION };
