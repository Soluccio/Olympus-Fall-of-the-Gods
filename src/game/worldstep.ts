// ============================================================
// OLYMPUS — Simulação: física/colisão, jogador, IA, chefes,
// projéteis, hitzones, telegraphs, armadilhas, pickups e salas.
// ============================================================
import {
  BOSSES,
  ENEMIES,
  WEAPONS,
  clamp,
} from "./data";
import { TILE } from "./world";
import type { Game } from "./engine";
import {
  angDiff,
  burst,
  damageEnemy,
  damagePlayer,
  doInteract,
  killEnemy,
  lightningFx,
  openBlessingReward,
  playerAttack,
  playerDodge,
  playerPotion,
  ringFx,
  spawnEnemy,
} from "./gameplay";
import type { Enemy, Telegraph } from "./types";

// ============================================================
// COLISÃO
// ============================================================
function tileBlocked(g: Game, tx: number, ty: number): boolean {
  const lvl = g.level;
  if (!lvl) return true;
  if (tx < 0 || ty < 0 || tx >= lvl.wTiles || ty >= lvl.hTiles) return true;
  const t = lvl.tiles[ty * lvl.wTiles + tx];
  return t === 0 || t === 2; // vazio/fora = bloqueia, parede = bloqueia; 1 chão, 3 perigo
}

function circleRect(px: number, py: number, r: number, rx: number, ry: number, rw: number, rh: number): boolean {
  const cx = clamp(px, rx, rx + rw);
  const cy = clamp(py, ry, ry + rh);
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy < r * r;
}

export function collidesAt(g: Game, x: number, y: number, r: number): boolean {
  const lvl = g.level;
  if (!lvl) return false;
  const minTx = Math.floor((x - r) / TILE);
  const maxTx = Math.floor((x + r) / TILE);
  const minTy = Math.floor((y - r) / TILE);
  const maxTy = Math.floor((y + r) / TILE);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (tileBlocked(g, tx, ty)) {
        if (circleRect(x, y, r, tx * TILE, ty * TILE, TILE, TILE)) return true;
      }
    }
  }
  for (const s of lvl.solids) {
    if ((s as unknown as { broken?: boolean }).broken) continue;
    if (circleRect(x, y, r, s.x, s.y, s.w, s.h)) return true;
  }
  for (const d of lvl.doors) {
    if (d.locked && circleRect(x, y, r, d.x, d.y, d.w, d.h)) return true;
  }
  return false;
}

function moveBody(g: Game, body: { x: number; y: number }, dx: number, dy: number, r: number): void {
  if (dx !== 0 && !collidesAt(g, body.x + dx, body.y, r)) body.x += dx;
  if (dy !== 0 && !collidesAt(g, body.x, body.y + dy, r)) body.y += dy;
}

function pointBlocked(g: Game, x: number, y: number): boolean {
  const lvl = g.level;
  if (!lvl) return false;
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (tileBlocked(g, tx, ty)) return true;
  for (const s of lvl.solids) {
    if ((s as unknown as { broken?: boolean }).broken) continue;
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return true;
  }
  return false;
}

// ============================================================
// STEP PRINCIPAL
// ============================================================
export function stepGame(g: Game, dt: number, visualOnly = false): void {
  // timers sempre avançam
  for (let i = g.timers.length - 1; i >= 0; i--) {
    g.timers[i].t -= dt;
    if (g.timers[i].t <= 0) {
      const fn = g.timers[i].fn;
      g.timers.splice(i, 1);
      fn();
    }
  }
  updateParticles(g, dt);
  updateTexts(g, dt);
  if (visualOnly || dt <= 0) return;

  pollGamepad(g);
  updatePlayer(g, dt);
  updateWeaponTimers(g, dt);

  // ataque contínuo segurado
  if (g.mouse.left) playerAttack(g, false);
  if (g.mouse.right) playerAttack(g, true);

  updateEnemies(g, dt);
  updateProjectiles(g, dt);
  updateZones(g, dt);
  updateTelegraphs(g, dt);
  updateFields(g, dt);
  updateTraps(g, dt);
  updatePickups(g, dt);
  updateAmbient(g, dt);
  updateRooms(g, dt);

  if (g.bossIntro) {
    g.bossIntro.t -= dt;
    if (g.bossIntro.t <= 0) g.bossIntro = null;
  }
}

function updateWeaponTimers(g: Game, dt: number): void {
  const store = (g as unknown as { wrt?: Record<number, { cd: number; sp: number; combo: number; ct: number }> }).wrt;
  if (store) {
    for (const k of Object.keys(store)) {
      const w = store[+k];
      w.cd = Math.max(0, w.cd - dt);
      w.sp = Math.max(0, w.sp - dt);
      w.ct = Math.max(0, w.ct - dt);
    }
  }
  const dc = g as unknown as { divineCd?: number };
  if (dc.divineCd) dc.divineCd = Math.max(0, dc.divineCd - dt);
  const p = g.player;
  if (p.bloodT > 0) {
    p.bloodT -= dt;
    if (p.bloodT <= 0) p.bloodStacks = 0;
  }
}

// ============================================================
// JOGADOR
// ============================================================
function pollGamepad(g: Game): void {
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && pads[0];
    if (!gp) return;
    const lx = gp.axes[0] || 0;
    const ly = gp.axes[1] || 0;
    const rx = gp.axes[2] || 0;
    const ry = gp.axes[3] || 0;
    g.touch.moveX = Math.abs(lx) > 0.22 ? lx : 0;
    g.touch.moveY = Math.abs(ly) > 0.22 ? ly : 0;
    if (Math.hypot(rx, ry) > 0.35) {
      g.player.facing = Math.atan2(ry, rx);
      g.mouse.wx = g.player.x + rx * 200;
      g.mouse.wy = g.player.y - 10 + ry * 200;
      (g as unknown as { padAim?: number }).padAim = 0.12;
    }
    const pressed = (i: number) => !!gp.buttons[i]?.pressed;
    const prev = g.gpPrev;
    while (prev.length < gp.buttons.length) prev.push(false);
    const edge = (i: number) => {
      const now = pressed(i);
      const was = prev[i];
      prev[i] = now;
      return now && !was;
    };
    if (pressed(7)) playerAttack(g, false);
    if (edge(6)) playerAttack(g, true);
    if (edge(0)) playerDodge(g);
    if (edge(2)) doInteract(g);
    if (edge(1)) playerPotion(g);
    if (edge(3)) {
      if (g.run) g.run.active = 1 - g.run.active;
    }
    if (edge(9)) {
      if (g.overlay === null) g.setOverlay("pause");
      else if (g.overlay === "pause") g.setOverlay(null);
    }
  } catch {
    /* gamepad opcional */
  }
}

function updatePlayer(g: Game, dt: number): void {
  const p = g.player;
  if (p.dead) {
    p.deadT -= dt;
    return;
  }
  const petrify = (p as unknown as { petrifyT?: number }).petrifyT || 0;
  if (petrify > 0) (p as unknown as { petrifyT: number }).petrifyT = petrify - dt;

  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.iframes = Math.max(0, p.iframes - dt);
  p.invulnT = Math.max(0, p.invulnT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.hitFlash = Math.max(0, p.hitFlash - dt);
  p.attackAnim = Math.max(0, p.attackAnim - dt);
  p.blockT = Math.max(0, p.blockT - dt);
  p.blockCd = Math.max(0, p.blockCd - dt);
  p.potionT = Math.max(0, p.potionT - dt);
  p.comboResetT = Math.max(0, p.comboResetT - dt);
  if (p.shieldCd > 0) p.shieldCd -= dt;

  // mira com mouse (quando não há gamepad ativo)
  if (Math.hypot(g.touch.moveX, g.touch.moveY) === 0 || true) {
    // mouse sempre atualiza facing se movimento recente do mouse
    p.facing = Math.atan2(g.mouse.wy - (p.y - 10), g.mouse.wx - p.x);
  }

  let mx = 0;
  let my = 0;
  if (petrify <= 0) {
    if (g.keys.has("KeyW") || g.keys.has("ArrowUp")) my -= 1;
    if (g.keys.has("KeyS") || g.keys.has("ArrowDown")) my += 1;
    if (g.keys.has("KeyA") || g.keys.has("ArrowLeft")) mx -= 1;
    if (g.keys.has("KeyD") || g.keys.has("ArrowRight")) mx += 1;
    if (g.touch.active || Math.abs(g.touch.moveX) > 0.05 || Math.abs(g.touch.moveY) > 0.05) {
      mx = g.touch.moveX;
      my = g.touch.moveY;
    }
  }
  const ml = Math.hypot(mx, my);
  if (ml > 1) {
    mx /= ml;
    my /= ml;
  }
  p.moving = ml > 0.1 && petrify <= 0;
  if (p.moving) p.moveAngle = Math.atan2(my, mx);

  if (p.dodgeT > 0) {
    p.dodgeT -= dt;
    const dashSpeed = 640;
    moveBody(g, p, p.dodgeDirX * dashSpeed * dt, p.dodgeDirY * dashSpeed * dt, p.r);
    p.walkT += dt * 14;
  } else if (petrify <= 0) {
    const targetVx = mx * p.stats.speed;
    const targetVy = my * p.stats.speed;
    const accel = 1 - Math.pow(0.0008, dt);
    p.vx += (targetVx - p.vx) * accel;
    p.vy += (targetVy - p.vy) * accel;
    moveBody(g, p, p.vx * dt, p.vy * dt, p.r);
    if (p.moving) p.walkT += dt * 10;
  } else {
    p.vx *= 0.8;
    p.vy *= 0.8;
  }

  // perigo de tiles (lava/veneno/raio do chão)
  const tx = Math.floor(p.x / TILE);
  const ty = Math.floor((p.y - 6) / TILE);
  const lvl = g.level;
  if (lvl && tx >= 0 && ty >= 0 && tx < lvl.wTiles && ty < lvl.hTiles) {
    if (lvl.tiles[ty * lvl.wTiles + tx] === 3) {
      const el = lvl.hazardElement;
      damagePlayer(g, lvl.theme === "crete" ? 8 : 10, { element: el, angle: 0 });
    }
  }
}

// ============================================================
// INIMIGOS
// ============================================================
function updateEnemies(g: Game, dt: number): void {
  const list = g.enemies;
  // separação
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.dead) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (b.dead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.r + b.r;
      if (d > 0.001 && d < min) {
        const push = (min - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        const wa = a.isBoss ? 0.15 : 1;
        const wb = b.isBoss ? 0.15 : 1;
        a.x -= nx * push * wa;
        a.y -= ny * push * wa;
        b.x += nx * push * wb;
        b.y += ny * push * wb;
      }
    }
  }

  for (const e of list) {
    e.animT += dt;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    // knockback integra e decai
    e.kbx *= Math.pow(0.0008, dt);
    e.kby *= Math.pow(0.0008, dt);

    updateEnemyStatus(g, e, dt);

    if (e.dead) {
      e.deathT -= dt;
      continue;
    }
    if (e.isBoss) {
      updateBoss(g, e, dt);
    } else {
      updateCommonEnemy(g, e, dt);
    }
    // integra knockback + velocidade
    if (!e.dead) {
      moveBody(g, e, (e.vx + e.kbx) * dt, (e.vy + e.kby) * dt, e.r);
    }
  }
  g.enemies = list.filter((e) => !(e.dead && e.deathT <= 0));
}

function updateEnemyStatus(g: Game, e: Enemy, dt: number): void {
  const s = e.status;
  if (s.burnT > 0) {
    s.burnT -= dt;
    s.burnTick -= dt;
    if (Math.random() < dt * 8) {
      g.particles.push({ x: e.x + (Math.random() - 0.5) * e.r, y: e.y - e.r * 0.6, vx: -20, vy: -70, life: 0.5, maxLife: 0.5, size: 3 + Math.random() * 3, color: Math.random() < 0.5 ? "#ff8a3d" : "#ffd23d", kind: "smoke", grav: -40, rot: 0, vrot: 0 });
    }
    if (s.burnTick <= 0) {
      s.burnTick = 0.5;
      const dot = Math.round(2.4 * s.burnStacks);
      if (dot > 0) {
        e.hp -= dot;
        addDotText(g, e, dot, "#ff9a3d");
        if (e.hp <= 0) killEnemy(g, e);
      }
    }
    if (s.burnT <= 0) s.burnStacks = 0;
  }
  if (s.poisonT > 0) {
    s.poisonT -= dt;
    s.poisonTick -= dt;
    if (Math.random() < dt * 6) g.particles.push({ x: e.x + (Math.random() - 0.5) * e.r, y: e.y - e.r * 0.5, vx: 0, vy: -40, life: 0.6, maxLife: 0.6, size: 3, color: "#7dff9b", kind: "glow", grav: -20, rot: 0, vrot: 0 });
    if (s.poisonTick <= 0) {
      s.poisonTick = 0.5;
      const dot = Math.round(1.7 * s.poisonStacks);
      if (dot > 0) {
        e.hp -= dot;
        addDotText(g, e, dot, "#7dff9b");
        if (e.hp <= 0) killEnemy(g, e);
      }
    }
    if (s.poisonT <= 0) s.poisonStacks = 0;
  }
  if (s.slowT > 0) s.slowT -= dt;
  if (s.freeze > 0) s.freeze -= dt;
  if (s.wetT > 0) s.wetT -= dt;
  if (s.weakT > 0) s.weakT -= dt;
  if (s.markT > 0) s.markT -= dt;
  if (s.shockT > 0) s.shockT -= dt;
  if (e.stunT > 0) e.stunT -= dt;
}

function addDotText(g: Game, e: Enemy, dmg: number, color: string): void {
  g.texts.push({ x: e.x + (Math.random() * 14 - 7), y: e.y - e.r - 4, vy: -34, life: 0.55, maxLife: 0.55, text: String(dmg), color, size: 12, crit: false });
}

function playerDist(e: Enemy, g: Game): number {
  return Math.hypot(g.player.x - e.x, g.player.y - e.y);
}

function updateCommonEnemy(g: Game, e: Enemy, dt: number): void {
  const p = g.player;
  const def = ENEMIES[e.defId];
  if (!def) return;
  const d = playerDist(e, g);
  const angleToP = Math.atan2(p.y - e.y, p.x - e.x);
  e.facing = angleToP;

  // congelado
  if (e.status.freeze > 0 || e.stunT > 0) {
    e.vx *= 0.8;
    e.vy *= 0.8;
    return;
  }
  const speedMul = e.status.slowT > 0 ? e.status.slowFactor : 1;
  const weakMul = e.status.weakT > 0 ? 0.85 : 1;

  switch (e.state) {
    case "idle":
    case "patrol": {
      e.stateT -= dt;
      e.vx *= 0.9;
      e.vy *= 0.9;
      if (d < 400) {
        e.state = "chase";
        e.attackCd = Math.min(e.attackCd, 0.3 + Math.random() * 0.5);
      } else if (e.stateT <= 0) {
        const wanderAngle = (e.wanderA ?? 0) + (Math.random() - 0.5) * 1.2;
        e.wanderA = wanderAngle;
        e.stateT = 1.5 + Math.random();
        e.vx = Math.cos(wanderAngle) * e.speed * 0.25;
        e.vy = Math.sin(wanderAngle) * e.speed * 0.25;
      }
      break;
    }
    case "chase": {
      e.attackCd -= dt;
      const reach = e.r + p.r + def.range * 0.72;
      if (d > reach) {
        // separação e aproximação
        e.vx = Math.cos(angleToP) * e.speed * speedMul;
        e.vy = Math.sin(angleToP) * e.speed * speedMul;
      } else {
        e.vx *= 0.6;
        e.vy *= 0.6;
        if (e.attackCd <= 0) {
          e.state = "windup";
          e.stateT = e.windup;
          e.windup = def.windup;
          beginEnemyAttack(g, e, def.kind);
        }
      }
      if (d > 620) e.state = "idle";
      break;
    }
    case "windup": {
      e.vx *= 0.75;
      e.vy *= 0.75;
      e.stateT -= dt;
      if (e.stateT <= 0) {
        executeEnemyAttack(g, e, def.kind, weakMul);
        e.state = "recover";
        e.stateT = 0.28;
        e.attackCd = def.attackCd * (0.85 + Math.random() * 0.3);
      }
      break;
    }
    case "attack":
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "recover";
        e.stateT = 0.3;
      }
      break;
    case "recover": {
      e.stateT -= dt;
      e.vx *= 0.85;
      e.vy *= 0.85;
      if (e.stateT <= 0) e.state = "chase";
      break;
    }
    default:
      e.state = "chase";
  }
}

// ---------------- Ataques de inimigos comuns ----------------
function enemyZone(g: Game, e: Enemy, range: number, arc: number, dmg: number, element: Enemy["status"] extends never ? never : import("./types").ElementId, status?: string): void {
  const p = g.player;
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  g.zones.push({
    uid: g.uid(), team: "enemy", shape: "arc", x: e.x, y: e.y - 6, x2: 0, y2: 0,
    r: range + e.r, angle: a, arc, w: 0, h: 0, dmg, element, life: 0.14, maxLife: 0.14,
    activeAt: 0, hitIds: new Set(), crit: false, knock: 120, source: e.defId, status,
  });
}

function enemyShot(g: Game, e: Enemy, speed: number, r: number, element: import("./types").ElementId, color: string, kind: string, dmg?: number, status?: string, spread = 0): void {
  const p = g.player;
  const base = Math.atan2(p.y - (e.y - 8), p.x - e.x);
  const a = base + (Math.random() - 0.5) * spread;
  g.projectiles.push({
    uid: g.uid(), x: e.x, y: e.y - 10, px: e.x, py: e.y - 10,
    vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r,
    dmg: dmg ?? e.damage, baseDmg: dmg ?? e.damage, element, team: "enemy",
    life: 3, pierce: 0, hitIds: new Set(), crit: false, color, kind,
    travel: 0, maxTravel: 900, statusApply: status,
  });
}

function beginEnemyAttack(g: Game, e: Enemy, kind: string): void {
  const p = g.player;
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  e.facing = a;
  if (kind === "slam") {
    // telegraph circular no próprio inimigo
    g.telegraphs.push(mkTg(g, "circle", e.x, e.y, 84, 0, 0, 0, 0, e.windup + 0.05, e.damage, "physical", "#ffd23d", "slam", e.uid, 200));
  } else if (kind === "heavy") {
    g.telegraphs.push(mkTg(g, "cone", e.x, e.y - 6, 60, a, 1.7, 0, 0, e.windup + 0.05, e.damage, "physical", "#ff8a8a", "heavy_cone", e.uid, 260));
  } else if (kind === "charger") {
    const len = 360;
    g.telegraphs.push(mkTg(g, "line", e.x, e.y - 6, 30, a, 0, e.x + Math.cos(a) * len, e.y - 6 + Math.sin(a) * len, e.windup + 0.05, e.damage, "shadow", "#c77dff", "charge_common", e.uid, 0));
  }
}

function executeEnemyAttack(g: Game, e: Enemy, kind: string, weakMul: number): void {
  const dmg = Math.round(e.damage * weakMul);
  switch (kind) {
    case "melee":
      enemyZone(g, e, 26, 1.5, dmg, "physical");
      break;
    case "fast_melee":
      enemyZone(g, e, 22, 1.3, dmg, "poison", "poison");
      break;
    case "shield":
      enemyZone(g, e, 26, 1.0, dmg, "physical");
      e.kbx += Math.cos(e.facing) * 170;
      e.kby += Math.sin(e.facing) * 170;
      break;
    case "spear":
      enemyZone(g, e, 50, 0.75, dmg, "lightning");
      e.kbx += Math.cos(e.facing) * 120;
      e.kby += Math.sin(e.facing) * 120;
      break;
    case "fast_combo": {
      enemyZone(g, e, 22, 1.4, dmg, "physical");
      for (let i = 1; i <= 2; i++) {
        g.timers.push({ t: i * 0.13, fn: () => { if (!e.dead) enemyZone(g, e, 22, 1.4, dmg, "physical"); } });
      }
      break;
    }
    case "ranged":
      enemyShot(g, e, 430, 5, "physical", "#e8dcc0", "arrow_e", dmg);
      g.audio.sfx("bow");
      break;
    case "ranged_fire":
      enemyShot(g, e, 340, 8, "fire", "#ff7a2f", "fireball", dmg, "burn");
      g.audio.sfx("fire");
      break;
    case "caster":
      for (let i = -1; i <= 1; i++) {
        const a = Math.atan2(g.player.y - e.y, g.player.x - e.x) + i * 0.22;
        g.projectiles.push({
          uid: g.uid(), x: e.x, y: e.y - 10, px: e.x, py: e.y - 10, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300,
          r: 7, dmg, baseDmg: dmg, element: "poison", team: "enemy", life: 3, pierce: 0, hitIds: new Set(),
          crit: false, color: "#7dff9b", kind: "bolt", travel: 0, maxTravel: 800, statusApply: "poison",
        });
      }
      g.audio.sfx("poison");
      break;
    case "caster_lightning":
      enemyShot(g, e, 380, 8, "lightning", "#9ad8ff", "orb_e", dmg);
      g.audio.sfx("magic");
      break;
    case "slam":
      // dano já sai do telegraph; som extra
      g.audio.sfx("slam");
      ringFx(g, e.x, e.y, "#ffd23d", 84);
      break;
    case "heavy":
      g.audio.sfx("slash_heavy");
      break;
    case "charger": {
      const a = e.facing;
      e.castData = e.castData || {};
      e.castData.chargeT = 0.42;
      e.castData.cdx = Math.cos(a);
      e.castData.cdy = Math.sin(a);
      break;
    }
    default:
      enemyZone(g, e, 24, 1.4, dmg, "physical");
  }
}

// ============================================================
// TELEGRAPHS
// ============================================================
function mkTg(
  g: Game, shape: Telegraph["shape"], x: number, y: number, r: number, angle: number, arc: number,
  x2: number, y2: number, delay: number, dmg: number, element: import("./types").ElementId,
  color: string, attackRef: string, sourceUid: number, knock: number,
): Telegraph {
  return { uid: g.uid(), shape, x, y, x2, y2, r, angle, arc, w: 0, h: 0, delay, maxDelay: delay, dmg, element, color, fired: false, attackRef, sourceUid, knock };
}

function updateTelegraphs(g: Game, dt: number): void {
  for (let i = g.telegraphs.length - 1; i >= 0; i--) {
    const tg = g.telegraphs[i];
    tg.delay -= dt;
    if (tg.delay <= 0 && !tg.fired) {
      tg.fired = true;
      fireTelegraph(g, tg);
      g.telegraphs.splice(i, 1);
    }
  }
}

function fireTelegraph(g: Game, tg: Telegraph): void {
  const zoneBase = {
    uid: g.uid(), team: "enemy" as const, x: tg.x, y: tg.y, x2: tg.x2, y2: tg.y2,
    r: tg.r, angle: tg.angle, arc: tg.arc, w: tg.w, h: tg.h, dmg: tg.dmg, element: tg.element,
    life: 0.16, maxLife: 0.16, activeAt: 0, hitIds: new Set<number>(), crit: false,
    knock: tg.knock, source: tg.attackRef,
  };
  if (tg.shape === "circle") g.zones.push({ ...zoneBase, shape: "circle" });
  else if (tg.shape === "cone") g.zones.push({ ...zoneBase, shape: "arc" });
  else if (tg.shape === "rect") g.zones.push({ ...zoneBase, shape: "rect" });
  else if (tg.shape === "line") g.zones.push({ ...zoneBase, shape: "segment" });

  const src = g.enemies.find((e) => e.uid === tg.sourceUid);
  switch (tg.attackRef) {
    case "slam":
      ringFx(g, tg.x, tg.y, "#ffd23d", tg.r);
      burst(g, tg.x, tg.y, "#b8a080", 18, 240);
      g.addShake(7, 0.28);
      g.audio.sfx("slam");
      break;
    case "heavy_cone":
      g.addShake(5, 0.2);
      g.audio.sfx("slash_heavy");
      break;
    case "cerb_charge":
      if (src) {
        src.castData = src.castData || {};
        src.castData.chargeT = 0.72;
        src.castData.cdx = Math.cos(tg.angle);
        src.castData.cdy = Math.sin(tg.angle);
        g.audio.sfx("boss_roar");
      }
      break;
    case "mino_charge":
      if (src) {
        src.castData = src.castData || {};
        src.castData.chargeT = 0.85;
        src.castData.cdx = Math.cos(tg.angle);
        src.castData.cdy = Math.sin(tg.angle);
        g.audio.sfx("boss_roar");
      }
      break;
    case "charge_common":
      if (src) {
        src.castData = src.castData || {};
        src.castData.chargeT = 0.4;
        src.castData.cdx = Math.cos(tg.angle);
        src.castData.cdy = Math.sin(tg.angle);
      }
      break;
    case "stomp": {
      ringFx(g, tg.x, tg.y, "#ff7a2f", tg.r);
      g.addShake(10, 0.4);
      g.audio.sfx("slam");
      const boss = src;
      const n = boss && (boss.phase || 1) >= 2 ? 12 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        g.projectiles.push({
          uid: g.uid(), x: tg.x, y: tg.y, px: tg.x, py: tg.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210,
          r: 13, dmg: Math.round(tg.dmg * 0.7), baseDmg: tg.dmg, element: "fire", team: "enemy",
          life: 1.8, pierce: 0, hitIds: new Set(), crit: false, color: "#ff8a3d", kind: "wave_e",
          travel: 0, maxTravel: 320,
        });
      }
      break;
    }
    case "gaze": {
      // petrifica apenas se o jogador estiver no cone e sem pilar protegendo
      const p = g.player;
      const d = Math.hypot(p.x - tg.x, p.y - tg.y);
      const ang = Math.atan2(p.y - tg.y, p.x - tg.x);
      if (d < tg.r && Math.abs(angDiff(ang, tg.angle)) < tg.arc / 2) {
        let blocked = false;
        for (const s of g.level?.solids || []) {
          if (s.kind !== "pillar" || (s as unknown as { broken?: boolean }).broken) continue;
          const cx = clamp(tg.x, s.x, s.x + s.w);
          const cy = clamp(tg.y, s.y, s.y + s.h);
          // distância do pilar à linha do olhar
          const px = p.x - tg.x;
          const py = p.y - tg.y;
          const len2 = px * px + py * py || 1;
          let tt = ((cx - tg.x) * px + (cy - tg.y) * py) / len2;
          tt = clamp(tt, 0, 1);
          const qx = tg.x + tt * px;
          const qy = tg.y + tt * py;
          if (Math.hypot(cx - qx, cy - qy) < 30) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          (p as unknown as { petrifyT: number }).petrifyT = 1.5;
          g.audio.sfx("petrify");
          ringFx(g, p.x, p.y - 10, "#7dffb0", 60);
          g.addToast("Petrificado!", "Saia do olhar da Medusa!", "#7dffb0");
        }
      }
      break;
    }
    case "toxic_pool":
      g.fields.push({ x: tg.x, y: tg.y, w: 0, h: 0, r: tg.r, life: 4.2, maxLife: 4.2, tick: 0, element: "poison", dmg: 11, team: "enemy", color: "#7dff9b" });
      break;
    case "divine_bolt":
    case "zeus_bolt":
      lightningFx(g, tg.x, tg.y);
      break;
    case "mino_axe":
      g.addShake(8, 0.3);
      g.audio.sfx("slam");
      break;
    default:
      break;
  }
}

// ============================================================
// CHEFES — DIRETOR + PADRÕES
// ============================================================
function updateBoss(g: Game, e: Enemy, dt: number): void {
  if (g.bossIntro) {
    e.animT += dt;
    return;
  }
  const def = e.bossDef || BOSSES[e.bossId || "cerberus"];
  const p = g.player;
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  e.facing = Math.atan2(p.y - e.y, p.x - e.x);

  // fases
  const hpR = e.hp / e.maxHp;
  let targetPhase = e.phase || 1;
  if (e.bossId === "zeus") targetPhase = hpR < 0.3 ? 3 : hpR < 0.65 ? 2 : 1;
  else targetPhase = hpR < 0.5 ? 2 : 1;
  if (targetPhase !== e.phase) {
    e.phase = targetPhase;
    g.telegraphs = [];
    g.projectiles = g.projectiles.filter((pr) => pr.team === "player");
    g.audio.sfx("phase");
    g.addShake(10, 0.5);
    ringFx(g, e.x, e.y - 30, "#ffd23d", 180);
    g.addToast(`${def.name} — Fase ${targetPhase}`, phaseSubtitle(e.bossId || "", targetPhase), "#ffd23d");
    e.state = "windup";
    e.stateT = 1.4;
    e.attackName = "phase_shift";
    if (e.bossId === "minotaur" && targetPhase === 2) {
      // destrói alguns pilares (não bloqueia arena)
      const pillars = g.level?.solids.filter((s) => s.kind === "pillar" && !(s as unknown as { broken?: boolean }).broken) || [];
      pillars.slice(0, 2).forEach((s) => {
        (s as unknown as { broken: boolean }).broken = true;
        burst(g, s.x + 16, s.y + 16, "#b8a080", 20, 220);
      });
    }
    if (e.bossId === "zeus" && targetPhase === 3) {
      // tempestade em partes da arena
      for (let i = 0; i < 4; i++) {
        const x = 200 + Math.random() * (g.level!.wTiles * TILE - 400);
        const y = 160 + Math.random() * (g.level!.hTiles * TILE - 320);
        g.fields.push({ x, y, w: 0, h: 0, r: 80, life: 6, maxLife: 6, tick: 0, element: "lightning", dmg: 14, team: "enemy", color: "#9ad8ff" });
      }
    }
    return;
  }

  // carga ativa
  const cd = e.castData || {};
  if (cd.chargeT && cd.chargeT > 0) {
    cd.chargeT -= dt;
    const sp = e.bossId === "minotaur" ? 560 : e.bossId === "zeus" ? 640 : 620;
    const dx = (cd.cdx || 0) * sp * dt;
    const dy = (cd.cdy || 0) * sp * dt;
    moveBody(g, e, dx, dy, e.r);
    // contato
    if (d < e.r + p.r + 8 && p.invulnT <= 0 && p.dodgeT <= 0) {
      damagePlayer(g, Math.round(e.damage * 1.3), { element: e.bossId === "cerberus" ? "fire" : "physical", angle: Math.atan2(p.y - e.y, p.x - e.x) });
    }
    // colisão com pilares (Minotauro atordoa)
    if (e.bossId === "minotaur") {
      for (const s of g.level?.solids || []) {
        if (s.kind !== "pillar" || (s as unknown as { broken?: boolean }).broken) continue;
        if (circleRect(e.x, e.y, e.r, s.x - 6, s.y - 6, s.w + 12, s.h + 12)) {
          (s as unknown as { broken: boolean }).broken = true;
          e.stunT = 2.4;
          e.state = "stun";
          cd.chargeT = 0;
          ringFx(g, s.x + 16, s.y + 16, "#e8c069", 90);
          burst(g, s.x + 16, s.y + 16, "#b8a080", 26, 280);
          g.addShake(12, 0.5);
          g.audio.sfx("slam");
          g.addToast("O Minotauro atordoou-se no pilar!", "Ataque a abertura.", "#ffd23d");
          return;
        }
      }
    }
    // bateu numa parede?
    if (collidesAt(g, e.x + (cd.cdx || 0) * 6, e.y + (cd.cdy || 0) * 6, e.r)) {
      cd.chargeT = 0;
      g.addShake(6, 0.25);
      g.audio.sfx("slam");
    }
    e.animT += dt * 2;
    return;
  }

  switch (e.state) {
    case "idle": {
      e.vx *= 0.9;
      e.vy *= 0.9;
      e.attackCd -= dt;
      // mantém distância média
      const desired = e.bossId === "zeus" ? 300 : e.bossId === "medusa" ? 280 : 120;
      if (d > desired + 60) {
        e.vx = Math.cos(e.facing) * e.speed * 0.8;
        e.vy = Math.sin(e.facing) * e.speed * 0.8;
      } else if (d < desired - 80) {
        e.vx = -Math.cos(e.facing) * e.speed * 0.6;
        e.vy = -Math.sin(e.facing) * e.speed * 0.6;
      }
      if (e.attackCd <= 0) {
        pickBossAttack(g, e);
      }
      break;
    }
    case "windup": {
      e.vx *= 0.8;
      e.vy *= 0.8;
      e.stateT -= dt;
      if (e.stateT <= 0) {
        fireBossAttack(g, e);
      }
      break;
    }
    case "attack": {
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "recover";
        e.stateT = bossRecover(e);
      }
      break;
    }
    case "recover": {
      e.stateT -= dt;
      e.vx *= 0.85;
      e.vy *= 0.85;
      if (e.stateT <= 0) {
        e.state = "idle";
        e.attackCd = bossGap(e);
      }
      break;
    }
    case "stun": {
      e.vx *= 0.8;
      e.vy *= 0.8;
      e.stunT -= dt;
      if (e.stunT <= 0) {
        e.state = "recover";
        e.stateT = 0.6;
      }
      break;
    }
    default:
      e.state = "idle";
  }
}

function phaseSubtitle(id: string, ph: number): string {
  if (id === "cerberus") return ph === 2 ? "As chamas internas despertam..." : "";
  if (id === "minotaur") return ph === 2 ? "O Labirinto treme de fúria..." : "";
  if (id === "medusa") return ph === 2 ? "As serpentes sibilam em coro..." : "";
  if (id === "zeus") return ph === 2 ? "A Tempestade Eterna começa." : "A QUEDA DE UM DEUS";
  return "";
}

function bossGap(e: Enemy): number {
  const ph = e.phase || 1;
  const base: Record<string, number> = { cerberus: 1.5, minotaur: 1.7, medusa: 1.5, zeus: ph >= 3 ? 0.9 : ph === 2 ? 1.1 : 1.4 };
  let g0 = base[e.bossId || "cerberus"] || 1.5;
  if (ph >= 2 && e.bossId !== "zeus") g0 *= 0.65;
  return g0 * (0.85 + Math.random() * 0.3);
}
function bossRecover(e: Enemy): number {
  return e.attackName === "phase_shift" ? 0.4 : 0.5;
}

function pickBossAttack(g: Game, e: Enemy): void {
  const id = e.bossId || "cerberus";
  const ph = e.phase || 1;
  const r = Math.random();
  let name = "bite";
  if (id === "cerberus") {
    if (ph >= 2 && r < 0.22) name = "bite_charge";
    else if (r < 0.34) name = "bite_triple";
    else if (r < 0.58) name = "charge";
    else if (r < 0.8) name = "breath";
    else name = "stomp";
  } else if (id === "minotaur") {
    if (r < 0.3) name = "axe";
    else if (r < 0.58) name = "charge";
    else if (r < 0.78) name = "ground_break";
    else name = "spin";
    if (ph >= 2 && r < 0.18) name = "charge";
  } else if (id === "medusa") {
    if (r < 0.28) name = "gaze";
    else if (r < 0.52) name = "venom_burst";
    else if (r < 0.7) name = "summon";
    else name = "toxic_tide";
    if (ph >= 2 && r < 0.2) name = "venom_burst";
  } else {
    // zeus
    if (ph === 1) {
      if (r < 0.34) name = "z_bolts";
      else if (r < 0.6) name = "z_orbs";
      else if (r < 0.82) name = "z_strike";
      else name = "z_blink";
    } else if (ph === 2) {
      if (r < 0.26) name = "z_bolts_multi";
      else if (r < 0.5) name = "z_waves";
      else if (r < 0.7) name = "z_charge";
      else if (r < 0.86) name = "z_strike";
      else name = "z_blink";
    } else {
      if (r < 0.24) name = "z_bolts_multi";
      else if (r < 0.44) name = "z_judgment";
      else if (r < 0.62) name = "z_waves";
      else if (r < 0.78) name = "z_charge";
      else name = "z_bolts";
    }
  }
  e.attackName = name;
  beginBossAttack(g, e, name);
}

function beginBossAttack(g: Game, e: Enemy, name: string): void {
  const p = g.player;
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  const wind: Record<string, number> = {
    bite_triple: 0.55, bite_charge: 0.5, bite: 0.45, charge: 0.72, breath: 0.7, stomp: 0.8,
    axe: 0.62, ground_break: 0.7, spin: 0.5,
    gaze: 0.95, venom_burst: 0.55, summon: 0.6, toxic_tide: 0.7,
    z_bolts: 0.5, z_orbs: 0.55, z_strike: 0.8, z_blink: 0.4,
    z_bolts_multi: 0.6, z_waves: 0.6, z_charge: 0.7, z_judgment: 1.1,
  };
  e.state = "windup";
  e.stateT = wind[name] ?? 0.6;
  e.castData = e.castData || {};
  e.castData.baseAngle = a;

  switch (name) {
    case "bite_triple":
    case "bite_charge":
      g.telegraphs.push(mkTg(g, "cone", e.x + Math.cos(a) * 30, e.y - 6 + Math.sin(a) * 30, 72, a, 1.5, 0, 0, e.stateT, e.damage, "physical", "#ff9a3d", "cerb_bite", e.uid, 160));
      break;
    case "charge":
      g.telegraphs.push(mkTg(g, "line", e.x, e.y - 6, 34, a, 0, e.x + Math.cos(a) * 520, e.y - 6 + Math.sin(a) * 520, e.stateT, Math.round(e.damage * 1.3), "fire", "#ff5a2d", e.bossId === "minotaur" ? "mino_charge" : "cerb_charge", e.uid, 0));
      break;
    case "breath":
      g.telegraphs.push(mkTg(g, "cone", e.x + Math.cos(a) * 20, e.y - 6 + Math.sin(a) * 20, 195, a, 1.15, 0, 0, e.stateT, e.damage, "fire", "#ff7a2f", "cerb_breath", e.uid, 120));
      break;
    case "stomp":
      g.telegraphs.push(mkTg(g, "circle", e.x, e.y, 150, 0, 0, 0, 0, e.stateT, Math.round(e.damage * 1.2), "fire", "#ffd23d", "stomp", e.uid, 220));
      break;
    case "axe":
      g.telegraphs.push(mkTg(g, "cone", e.x, e.y - 6, 96, a, 1.5, 0, 0, e.stateT, Math.round(e.damage * 1.25), "physical", "#ffe9a8", "mino_axe", e.uid, 320));
      break;
    case "ground_break":
      g.telegraphs.push(mkTg(g, "circle", e.x, e.y, 130, 0, 0, 0, 0, e.stateT, e.damage, "physical", "#ffd23d", "stomp", e.uid, 240));
      break;
    case "spin":
      g.telegraphs.push(mkTg(g, "circle", e.x, e.y, 112, 0, 0, 0, 0, e.stateT, e.damage, "physical", "#e8c069", "mino_spin", e.uid, 280));
      break;
    case "gaze":
      g.telegraphs.push(mkTg(g, "cone", e.x, e.y - 20, 380, a, 0.52, 0, 0, e.stateT, 0, "physical", "#7dffb0", "gaze", e.uid, 0));
      break;
    case "toxic_tide": {
      for (let i = 0; i < 5; i++) {
        const x = clamp(p.x + (Math.random() - 0.5) * 360, 120, g.level!.wTiles * TILE - 120);
        const y = clamp(p.y + (Math.random() - 0.5) * 280, 120, g.level!.hTiles * TILE - 120);
        g.telegraphs.push(mkTg(g, "circle", x, y, 68, 0, 0, 0, 0, e.stateT + i * 0.12, 0, "poison", "#7dff9b", "toxic_pool", e.uid, 0));
      }
      break;
    }
    case "z_strike":
      g.telegraphs.push(mkTg(g, "circle", p.x, p.y, 72, 0, 0, 0, 0, e.stateT, Math.round(e.damage * 1.35), "lightning", "#9ad8ff", "zeus_bolt", e.uid, 160));
      break;
    case "z_bolts":
      for (let i = 0; i < 3; i++) {
        const x = clamp(p.x + (Math.random() - 0.5) * 260, 80, g.level!.wTiles * TILE - 80);
        const y = clamp(p.y + (Math.random() - 0.5) * 220, 80, g.level!.hTiles * TILE - 80);
        g.telegraphs.push(mkTg(g, "circle", x, y, 46, 0, 0, 0, 0, e.stateT + i * 0.12, e.damage, "lightning", "#9ad8ff", "zeus_bolt", e.uid, 100));
      }
      break;
    case "z_bolts_multi":
      for (let i = 0; i < 7; i++) {
        const x = 120 + Math.random() * (g.level!.wTiles * TILE - 240);
        const y = 120 + Math.random() * (g.level!.hTiles * TILE - 240);
        g.telegraphs.push(mkTg(g, "circle", x, y, 44, 0, 0, 0, 0, e.stateT + i * 0.09, e.damage, "lightning", "#bfeaff", "zeus_bolt", e.uid, 100));
      }
      break;
    case "z_judgment":
      for (let i = 0; i < 10; i++) {
        const a2 = (i / 10) * Math.PI * 2;
        const x = e.x + Math.cos(a2) * 170;
        const y = e.y + Math.sin(a2) * 130;
        g.telegraphs.push(mkTg(g, "circle", x, y, 52, 0, 0, 0, 0, e.stateT * 0.6 + i * 0.05, Math.round(e.damage * 1.1), "lightning", "#ffffff", "zeus_bolt", e.uid, 120));
      }
      g.telegraphs.push(mkTg(g, "circle", e.x, e.y, 90, 0, 0, 0, 0, e.stateT, Math.round(e.damage * 1.4), "lightning", "#ffd23d", "zeus_bolt", e.uid, 200));
      break;
    case "z_charge":
      g.telegraphs.push(mkTg(g, "line", e.x, e.y - 10, 40, a, 0, e.x + Math.cos(a) * 560, e.y - 10 + Math.sin(a) * 560, e.stateT, Math.round(e.damage * 1.3), "lightning", "#bfeaff", "cerb_charge", e.uid, 0));
      break;
    default:
      break;
  }
}

function fireBossAttack(g: Game, e: Enemy): void {
  const name = e.attackName || "bite";
  const p = g.player;
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  e.state = "attack";
  e.stateT = 0.3;

  switch (name) {
    case "bite_triple": {
      // as outras duas mordidas em sequência
      for (let i = 1; i <= 2; i++) {
        g.timers.push({
          t: i * 0.32,
          fn: () => {
            if (e.dead) return;
            const aa = Math.atan2(g.player.y - e.y, g.player.x - e.x);
            g.telegraphs.push(mkTg(g, "cone", e.x + Math.cos(aa) * 30, e.y - 6 + Math.sin(aa) * 30, 72, aa, 1.5, 0, 0, 0.2, e.damage, "physical", "#ff9a3d", "cerb_bite", e.uid, 160));
          },
        });
      }
      g.audio.sfx("boss_roar");
      break;
    }
    case "bite_charge": {
      g.timers.push({ t: 0.35, fn: () => { if (!e.dead) beginBossAttack(g, e, "charge"); } });
      break;
    }
    case "breath": {
      // partículas de chamas no cone
      for (let i = 0; i < 26; i++) {
        const aa = a + (Math.random() - 0.5) * 1.0;
        const rr = 40 + Math.random() * 150;
        g.particles.push({ x: e.x + Math.cos(aa) * rr, y: e.y - 8 + Math.sin(aa) * rr * 0.7, vx: Math.cos(aa) * 60, vy: Math.sin(aa) * 40 - 20, life: 0.5 + Math.random() * 0.3, maxLife: 0.8, size: 6 + Math.random() * 8, color: Math.random() < 0.5 ? "#ff7a2f" : "#ffd23d", kind: "glow", grav: -30, rot: 0, vrot: 0 });
      }
      if ((e.phase || 1) >= 2) {
        for (let i = 0; i < 3; i++) {
          const aa = a + (i - 1) * 0.4;
          g.fields.push({ x: e.x + Math.cos(aa) * 120, y: e.y - 6 + Math.sin(aa) * 90, w: 0, h: 0, r: 52, life: 3, maxLife: 3, tick: 0, element: "fire", dmg: 12, team: "enemy", color: "#ff7a2f" });
        }
      }
      g.audio.sfx("fire");
      break;
    }
    case "stomp":
      // telegraph já dispara efeitos no fireTelegraph
      break;
    case "spin": {
      g.zones.push({ uid: g.uid(), team: "enemy", shape: "circle", x: e.x, y: e.y - 6, x2: 0, y2: 0, r: 112, angle: 0, arc: 0, w: 0, h: 0, dmg: e.damage, element: "physical", life: 0.18, maxLife: 0.18, activeAt: 0, hitIds: new Set(), crit: false, knock: 280, source: "mino_spin" });
      ringFx(g, e.x, e.y - 6, "#e8c069", 112);
      g.audio.sfx("slash_heavy");
      break;
    }
    case "venom_burst": {
      const n = (e.phase || 1) >= 2 ? 12 : 9;
      for (let i = 0; i < n; i++) {
        const aa = a + (i / (n - 1) - 0.5) * 1.5;
        g.projectiles.push({ uid: g.uid(), x: e.x, y: e.y - 12, px: e.x, py: e.y - 12, vx: Math.cos(aa) * 310, vy: Math.sin(aa) * 310, r: 8, dmg: e.damage, baseDmg: e.damage, element: "poison", team: "enemy", life: 3.2, pierce: 0, hitIds: new Set(), crit: false, color: "#7dff9b", kind: "bolt", travel: 0, maxTravel: 760, statusApply: "poison" });
      }
      g.audio.sfx("poison");
      break;
    }
    case "summon": {
      const snakes = g.enemies.filter((x) => x.defId === "poison_snake" && !x.dead).length;
      if (snakes < 4) {
        for (let i = 0; i < 2; i++) {
          const sx = clamp(e.x + (i ? 70 : -70), 80, g.level!.wTiles * TILE - 80);
          const sy = clamp(e.y + 40, 120, g.level!.hTiles * TILE - 120);
          spawnEnemy(g, "poison_snake", sx, sy);
          burst(g, sx, sy - 10, "#7dff9b", 14, 180, "glow");
        }
        g.audio.sfx("poison");
        g.addToast("Medusa invocou serpentes!", "Limite de invocações ativo.", "#7dff9b");
      }
      break;
    }
    case "z_orbs": {
      for (let i = -1; i <= 1; i++) {
        const aa = a + i * 0.2;
        g.projectiles.push({ uid: g.uid(), x: e.x, y: e.y - 14, px: e.x, py: e.y - 14, vx: Math.cos(aa) * 380, vy: Math.sin(aa) * 380, r: 9, dmg: e.damage, baseDmg: e.damage, element: "lightning", team: "enemy", life: 3, pierce: 0, hitIds: new Set(), crit: false, color: "#9ad8ff", kind: "orb_e", travel: 0, maxTravel: 900 });
      }
      g.audio.sfx("magic");
      break;
    }
    case "z_waves": {
      const n = (e.phase || 1) >= 3 ? 18 : 14;
      for (let i = 0; i < n; i++) {
        const aa = (i / n) * Math.PI * 2;
        g.projectiles.push({ uid: g.uid(), x: e.x, y: e.y - 8, px: e.x, py: e.y - 8, vx: Math.cos(aa) * 230, vy: Math.sin(aa) * 230, r: 13, dmg: Math.round(e.damage * 0.8), baseDmg: e.damage, element: "lightning", team: "enemy", life: 2, pierce: 0, hitIds: new Set(), crit: false, color: "#9ad8ff", kind: "wave_e", travel: 0, maxTravel: 380 });
      }
      ringFx(g, e.x, e.y - 8, "#bfeaff", 120);
      g.audio.sfx("lightning");
      break;
    }
    case "z_blink": {
      burst(g, e.x, e.y - 20, "#bfeaff", 26, 260, "glow");
      const spots = [
        { x: g.level!.wTiles * TILE * 0.3, y: g.level!.hTiles * TILE * 0.3 },
        { x: g.level!.wTiles * TILE * 0.7, y: g.level!.hTiles * TILE * 0.3 },
        { x: g.level!.wTiles * TILE * 0.5, y: g.level!.hTiles * TILE * 0.55 },
      ];
      const s = spots[Math.floor(Math.random() * spots.length)];
      e.x = clamp(s.x + (Math.random() - 0.5) * 120, 100, g.level!.wTiles * TILE - 100);
      e.y = clamp(s.y + (Math.random() - 0.5) * 80, 100, g.level!.hTiles * TILE - 100);
      burst(g, e.x, e.y - 20, "#ffffff", 26, 260, "glow");
      g.audio.sfx("portal");
      e.state = "recover";
      e.stateT = 0.5;
      break;
    }
    case "z_judgment":
      g.audio.sfx("lightning");
      g.addShake(12, 0.6);
      break;
    default:
      break;
  }
}

// ============================================================
// PROJÉTEIS
// ============================================================
function updateProjectiles(g: Game, dt: number): void {
  const p = g.player;
  for (let i = g.projectiles.length - 1; i >= 0; i--) {
    const pr = g.projectiles[i];
    pr.px = pr.x;
    pr.py = pr.y;
    const moveDist = Math.hypot(pr.vx, pr.vy) * dt;
    const steps = Math.max(1, Math.ceil(moveDist / 9));
    const sx = (pr.vx * dt) / steps;
    const sy = (pr.vy * dt) / steps;
    let dead = false;
    for (let s = 0; s < steps && !dead; s++) {
      pr.x += sx;
      pr.y += sy;
      pr.travel += Math.hypot(sx, sy);
      // paredes
      if (pointBlocked(g, pr.x, pr.y)) {
        burst(g, pr.x, pr.y, pr.color, 5, 110, "glow");
        dead = true;
        break;
      }
      // alvos
      if (pr.team === "player") {
        for (const e of g.enemies) {
          if (e.dead || pr.hitIds.has(e.uid)) continue;
          if (Math.hypot(e.x - pr.x, e.y - (pr.y - 4)) < e.r + pr.r) {
            pr.hitIds.add(e.uid);
            const crit = pr.crit;
            damageEnemy(g, e, pr.dmg, {
              element: pr.element, crit, knock: pr.kind === "wave" ? 300 : 70,
              angle: Math.atan2(pr.vy, pr.vx), source: (pr as unknown as { source?: string }).source || pr.kind,
              status: pr.statusApply,
            });
            if (pr.kind === "arrow" && crit) {
              // raio do crítico do Arco da Tempestade (o dano crítico já é 150%)
              lightningFx(g, e.x, e.y - 8);
            }
            if (pr.pierce > 0) pr.pierce--;
            else {
              dead = true;
              break;
            }
          }
        }
      } else {
        if (!p.dead && Math.hypot(p.x - pr.x, p.y - 10 - pr.y) < p.r + pr.r) {
          damagePlayer(g, pr.dmg, { element: pr.element, angle: Math.atan2(pr.vy, pr.vx), source: pr.kind });
          if (pr.statusApply === "poison") {
            // jogador não tem status de veneno persistente; dano direto já aplicado
          }
          dead = true;
        }
      }
    }
    pr.life -= dt;
    if (pr.life <= 0 || pr.travel > pr.maxTravel + 40) dead = true;
    if (dead) g.projectiles.splice(i, 1);
  }
  if (g.projectiles.length > 220) g.projectiles.splice(0, g.projectiles.length - 220);
}

// ============================================================
// HITZONES
// ============================================================
function updateZones(g: Game, dt: number): void {
  const p = g.player;
  for (let i = g.zones.length - 1; i >= 0; i--) {
    const z = g.zones[i];
    z.life -= dt;
    const active = z.life > z.maxLife - 0.18 || z.maxLife <= 0.18; // janela ativa
    if (active) {
      if (z.team === "player") {
        for (const e of g.enemies) {
          if (e.dead || z.hitIds.has(e.uid)) continue;
          if (zoneHits(z, e.x, e.y - 6, e.r)) {
            z.hitIds.add(e.uid);
            damageEnemy(g, e, z.dmg, {
              element: z.element, crit: z.crit, knock: z.knock,
              angle: z.shape === "arc" || z.shape === "segment" ? z.angle : Math.atan2(e.y - z.y, e.x - z.x),
              source: z.source, status: z.status || z.statusApply, melee: z.melee,
            });
          }
        }
      } else {
        if (!p.dead && !z.hitIds.has(-1)) {
          if (zoneHits(z, p.x, p.y - 8, p.r)) {
            z.hitIds.add(-1);
            damagePlayer(g, z.dmg, { element: z.element, angle: z.shape === "arc" || z.shape === "segment" ? z.angle : Math.atan2(p.y - z.y, p.x - z.x), source: z.source });
          }
        }
      }
    }
    if (z.life <= 0) g.zones.splice(i, 1);
  }
}

function zoneHits(z: import("./types").HitZone, tx: number, ty: number, tr: number): boolean {
  if (z.shape === "circle") {
    return Math.hypot(tx - z.x, ty - z.y) < z.r + tr;
  }
  if (z.shape === "arc") {
    const dx = tx - z.x;
    const dy = ty - z.y;
    const d = Math.hypot(dx, dy);
    if (d > z.r + tr) return false;
    if (d < 0.001) return true;
    const a = Math.atan2(dy, dx);
    return Math.abs(angDiff(a, z.angle)) < z.arc / 2 + Math.asin(clamp(tr / Math.max(1, d), 0, 1)) * 0.6;
  }
  if (z.shape === "rect") {
    const cos = Math.cos(-z.angle);
    const sin = Math.sin(-z.angle);
    const dx = tx - z.x;
    const dy = ty - z.y;
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    return Math.abs(lx) < z.w / 2 + tr && Math.abs(ly) < z.h / 2 + tr;
  }
  // segment
  const dx = z.x2 - z.x;
  const dy = z.y2 - z.y;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((tx - z.x) * dx + (ty - z.y) * dy) / len2;
  t = clamp(t, 0, 1);
  const qx = z.x + t * dx;
  const qy = z.y + t * dy;
  return Math.hypot(tx - qx, ty - qy) < z.r + tr;
}

// ============================================================
// CAMPOS PERSISTENTES
// ============================================================
function updateFields(g: Game, dt: number): void {
  const p = g.player;
  for (let i = g.fields.length - 1; i >= 0; i--) {
    const f = g.fields[i];
    f.life -= dt;
    f.tick -= dt;
    if (f.tick <= 0) {
      f.tick = 0.5;
      if (f.team === "player") {
        for (const e of g.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) {
            damageEnemy(g, e, f.dmg, { element: f.element as import("./types").ElementId, noProc: true, source: "field" });
          }
        }
      } else if (!p.dead && Math.hypot(p.x - f.x, p.y - f.y) < f.r + p.r) {
        damagePlayer(g, f.dmg, { element: f.element as import("./types").ElementId });
      }
    }
    if (Math.random() < dt * 10) {
      g.particles.push({ x: f.x + (Math.random() - 0.5) * f.r * 1.6, y: f.y + (Math.random() - 0.5) * f.r * 1.2, vx: 0, vy: -30, life: 0.6, maxLife: 0.6, size: 4 + Math.random() * 4, color: f.color, kind: "glow", grav: -20, rot: 0, vrot: 0 });
    }
    if (f.life <= 0) g.fields.splice(i, 1);
  }
}

// ============================================================
// ARMADILHAS
// ============================================================
function updateTraps(g: Game, _dt: number): void {
  const p = g.player;
  const time = g.time;
  for (const t of g.level?.traps || []) {
    const phase = ((time + t.offset) % t.period) / t.period;
    const active = phase > 0.55 && phase < 0.85;
    if (active && !p.dead && circleRect(p.x, p.y - 8, p.r, t.x, t.y, t.w, t.h)) {
      damagePlayer(g, t.kind === "spikes" ? 12 : 14, { element: t.kind === "firevent" ? "fire" : t.kind === "lightning" ? "lightning" : "physical" });
    }
  }
}

// ============================================================
// PICKUPS
// ============================================================
function updatePickups(g: Game, dt: number): void {
  const p = g.player;
  for (let i = g.pickups.length - 1; i >= 0; i--) {
    const pk = g.pickups[i];
    pk.t += dt;
    pk.vy += 420 * dt;
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    pk.vx *= Math.pow(0.02, dt);
    if (pk.y > 0 && pointBlocked(g, pk.x, pk.y + 6)) {
      pk.y -= 4;
      pk.vy *= -0.4;
      pk.vx *= 0.7;
    }
    const d = Math.hypot(p.x - pk.x, p.y - 8 - pk.y);
    if (pk.t > 0.35 && d < 150) {
      const a = Math.atan2(p.y - 8 - pk.y, p.x - pk.x);
      pk.x += Math.cos(a) * 260 * dt;
      pk.y += Math.sin(a) * 260 * dt;
    }
    if (d < 24) {
      if (pk.kind === "coin" && g.run) {
        g.run.gold += pk.amount;
        g.audio.sfx("coin");
      }
      g.pickups.splice(i, 1);
    }
  }
}

// ============================================================
// PARTÍCULAS / TEXTOS
// ============================================================
function updateParticles(g: Game, dt: number): void {
  for (let i = g.particles.length - 1; i >= 0; i--) {
    const pt = g.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += pt.grav * dt;
    pt.rot += pt.vrot * dt;
    if (pt.life <= 0) g.particles.splice(i, 1);
  }
}
function updateTexts(g: Game, dt: number): void {
  for (let i = g.texts.length - 1; i >= 0; i--) {
    const t = g.texts[i];
    t.life -= dt;
    t.y += t.vy * dt;
    t.vy *= 0.94;
    if (t.life <= 0) g.texts.splice(i, 1);
  }
}

// ============================================================
// AMBIENTE
// ============================================================
function updateAmbient(g: Game, dt: number): void {
  const theme = g.level?.theme;
  if (!theme || g.scene === "menu") return;
  const rate = theme === "tartarus" ? 14 : theme === "sanctuary" ? 10 : theme === "olympus" ? 8 : 6;
  if (Math.random() < dt * rate) {
    const cam = g.cam;
    const z = cam.zoom;
    const x = cam.x + Math.random() * (g.cssW / z);
    const y = cam.y + Math.random() * (g.cssH / z);
    const kind = g.level?.ambient;
    const color = theme === "tartarus" ? (Math.random() < 0.5 ? "#ff8a3d" : "#8a8278") : theme === "crete" ? "#d8c090" : theme === "sanctuary" ? "#7dffb0" : "#cfe0ff";
    g.particles.push({
      x, y, vx: (Math.random() - 0.5) * 14, vy: kind === "ash" ? -24 - Math.random() * 20 : -12 - Math.random() * 14,
      life: 2.2 + Math.random() * 1.6, maxLife: 3.4, size: 1.6 + Math.random() * 2.6, color,
      kind: theme === "sanctuary" ? "spore" : theme === "olympus" ? "spark" : "ash", grav: 0, rot: 0, vrot: 0,
    });
  }
}

// ============================================================
// SALAS / ENCONTROS
// ============================================================
function updateRooms(g: Game, _dt: number): void {
  const lvl = g.level;
  if (!lvl || g.nodeIndex < 0) return;
  const p = g.player;
  for (const room of lvl.rooms) {
    if (room.kind === "boss" || room.kind === "safe" || room.kind === "treasure") continue;
    const rx = room.tx * TILE;
    const ry = room.ty * TILE;
    const rw = room.tw * TILE;
    const rh = room.th * TILE;
    const inside = p.x > rx - 20 && p.x < rx + rw + 20 && p.y > ry - 20 && p.y < ry + rh + 20;
    const activated = (room as unknown as { activated?: boolean }).activated;
    if (!activated && room.waves.length > 0 && inside) {
      activateRoom(g, room, rx, ry, rw, rh);
    }
    if (activated && !room.cleared) {
      const uids = (room as unknown as { uids?: number[] }).uids || [];
      const done = uids.every((u) => g.enemies.find((e) => e.uid === u)?.dead !== false || !g.enemies.find((e) => e.uid === u));
      if (done && uids.length > 0) clearRoom(g, room);
    }
  }
  // sala de chefe: marca limpa quando chefe morre
  if (lvl.rooms[0]?.kind === "boss") {
    const boss = g.enemies.find((e) => e.isBoss);
    if (!boss && g.run?.bosses.includes(lvl.nodeIndex === 3 ? "cerberus" : lvl.nodeIndex === 7 ? "minotaur" : lvl.nodeIndex === 11 ? "medusa" : "zeus")) {
      lvl.rooms[0].cleared = true;
    }
  }
}

function activateRoom(g: Game, room: import("./types").RoomDef, rx: number, ry: number, rw: number, rh: number): void {
  (room as unknown as { activated: boolean }).activated = true;
  (room as unknown as { uids: number[] }).uids = [];
  const eliteIdx = (room as unknown as { eliteAssign?: number }).eliteAssign ?? -1;
  const variants: Enemy["elite"][] = ["explosive", "swift", "armored", "vampiric", "elemental"];
  let spawned = 0;
  room.waves.forEach((group) => {
    group.forEach((defId) => {
      // posição dentro da sala, longe do jogador
      let x = rx + rw * (0.45 + Math.random() * 0.45);
      let y = ry + rh * (0.25 + Math.random() * 0.55);
      if (Math.hypot(g.player.x - x, g.player.y - y) < 230) {
        x = rx + rw * 0.8;
        y = ry + rh * (0.3 + Math.random() * 0.5);
      }
      x = clamp(x, rx + 40, rx + rw - 40);
      y = clamp(y, ry + 40, ry + rh - 40);
      const elite = spawned === eliteIdx ? g.rng.pick(variants) : "";
      const e = spawnEnemy(g, defId, x, y, elite);
      (room as unknown as { uids: number[] }).uids.push(e.uid);
      spawned++;
    });
  });
  // tranca portões
  for (const d of g.level?.doors || []) d.locked = true;
  g.audio.sfx("door");
  if (g.scene === "node" && g.nodeIndex >= 0) g.audio.setMode("combat");
  g.addToast("Combate!", "Derrote todos os inimigos para destrancar as passagens.", "#ff9a8a");
}

function clearRoom(g: Game, room: import("./types").RoomDef): void {
  room.cleared = true;
  // destranca se não houver outra sala ativa
  const anyActive = g.level?.rooms.some((r) => !r.cleared && (r as unknown as { activated?: boolean }).activated && r.waves.length > 0);
  if (!anyActive) {
    for (const d of g.level?.doors || []) d.locked = false;
    g.audio.sfx("door");
    if (g.nodeIndex >= 0 && g.level?.rooms.some((r) => r.kind === "boss") === false) g.audio.setMode("explore");
  }
  const cx = room.tx * TILE + (room.tw * TILE) / 2;
  const cy = room.ty * TILE + (room.th * TILE) / 2;
  ringFx(g, cx, cy, "#ffd23d", 70);
  burst(g, cx, cy, "#ffd23d", 16, 200);
  if (g.run) {
    const bonus = 8 + Math.round(g.rng.range(4, 14));
    g.run.gold += bonus;
    g.addToast("Área limpa!", `+${bonus} moedas encontradas.`, "#ffd23d");
  }
  if (room.reward === "blessing") {
    g.timers.push({ t: 0.9, fn: () => openBlessingReward(g, "Oferenda dos Deuses", null) });
  } else if (room.reward === "portal") {
    if (g.level?.portal) g.level.portal.enabled = true;
    for (const it of g.level?.interactables || []) if (it.kind === "portal") it.enabled = true;
    g.addToast("O portal foi desbloqueado!", "Continue para o próximo desafio.", "#7dff9b");
  }
}

// re-export para uso do renderer
export { WEAPONS };
