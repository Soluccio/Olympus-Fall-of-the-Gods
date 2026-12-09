// ============================================================
// OLYMPUS: FALL OF THE GODS — Interface React (menu, HUD,
// overlays, lojas, recompensas, santuário, morte e vitória).
// Toda a simulação vive no Game (Canvas).
// ============================================================
import { useEffect, useRef, useState } from "react";
import { Game } from "./game/engine";
import type { UISnapshot } from "./game/types";
import {
  BLESSINGS,
  DIVINES,
  NODES,
  PERM_UPGRADE_DEFS,
  RELICS,
  RARITY_LABEL,
  WEAPONS,
  formatTime,
} from "./game/data";

// ---------------- Ícones SVG ----------------
function Icon({ name, size = 22, className = "", style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    style,
  };
  let body: React.ReactNode = null;
  switch (name) {
    case "sword":
    case "blade":
      body = (<><path d="M14.5 3.5 20 3l-.5 5.5L9 19l-4-4L14.5 3.5Z" /><path d="m5 15 4 4" /><path d="m3 21 3-3" /><path d="m13 5 6 6" /></>);
      break;
    case "fire-sword":
      body = (<><path d="M14.5 3.5 20 3l-.5 5.5L9 19l-4-4L14.5 3.5Z" /><path d="M13 2c1 2-1 3-1 5 2-1 3-2 3-4 2 3 0 6-2 7" stroke="#ff8a3d" /><path d="m3 21 3-3" /></>);
      break;
    case "bow":
      body = (<><path d="M6 3c8 2 12 6 14 14" /><path d="M6 3c-2 6 0 12 6 16" /><path d="M4 20 20 4" /><path d="m17 3 4 1-1 4" /></>);
      break;
    case "daggers":
      body = (<><path d="M4 20 14 10l-2-2L2 18l2 2Z" /><path d="m13 9 2-2 4 4-2 2-4-4Z" /><path d="M20 4l-3 1 2 2 1-3Z" /><path d="M11 21l9-9-2-2-9 9 2 2Z" /></>);
      break;
    case "trident":
      body = (<><path d="M12 3v18" /><path d="M7 3v5a5 5 0 0 0 10 0V3" /><path d="M7 3l-2 3M17 3l2 3" /><path d="M9 21h6" /></>);
      break;
    case "axe":
      body = (<><path d="M6 21 16 4" /><path d="M15 3c4 0 6 3 5 7-3 1-6-1-7-4l2-3Z" /><path d="m4 17 3 3" /></>);
      break;
    case "scepter":
      body = (<><path d="M7 21 17 3" /><circle cx="18" cy="5" r="2.5" /><path d="M5 17l3 3" /><path d="m15 8 3 3" /></>);
      break;
    case "shield":
    case "aegis":
      body = (<><path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>);
      break;
    case "shield-holy":
      body = (<><path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z" /><path d="M12 8v8M8 12h8" /></>);
      break;
    case "reflect":
      body = (<><path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z" /><path d="m9 10 6 4M15 10l-6 4" /></>);
      break;
    case "bolt":
    case "divine-bolt":
      body = (<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />);
      break;
    case "bolt-strike":
      body = (<><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" /><path d="M3 22h18" /></>);
      break;
    case "chain":
      body = (<><path d="M10 14a4 4 0 0 0 6 0l2-2a4 4 0 0 0-6-6l-1 1" /><path d="M14 10a4 4 0 0 0-6 0l-2 2a4 4 0 0 0 6 6l1-1" /></>);
      break;
    case "anvil":
      body = (<><path d="M3 8h18c0 3-2 4-5 4H8c-3 0-5-1-5-4Z" /><path d="M9 12v4M7 20h10M10 16h4l1 4H9l1-4Z" /></>);
      break;
    case "flame":
    case "divine-flame":
      body = (<path d="M12 2c1 4-3 5-3 9a5 5 0 0 0 10 0c0-2-1-3-2-4 0 2-1 3-2 3 1-3-1-6-3-8Z" />);
      break;
    case "explosion":
      body = (<><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3" /><circle cx="12" cy="12" r="3" /></>);
      break;
    case "wave":
      body = (<><path d="M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0" /><path d="M2 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0" /><path d="M2 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0" /></>);
      break;
    case "drop":
      body = (<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z" />);
      break;
    case "wing":
      body = (<><path d="M3 12c6-1 10-5 12-9 2 6 0 12-6 15" /><path d="M3 12c4 1 7 3 9 6" /><path d="M15 3c3 1 5 3 6 6" /></>);
      break;
    case "dash":
      body = (<><path d="M4 12h10" /><path d="m10 6 6 6-6 6" /><path d="M20 5v14" /></>);
      break;
    case "gauntlet":
      body = (<><path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V5a1.5 1.5 0 0 1 3 0v5M13 10V6a1.5 1.5 0 0 1 3 0v6c0 4-2 7-6 7s-6-2-6-6v-2a1.5 1.5 0 0 1 3 0" /></>);
      break;
    case "wind":
      body = (<><path d="M3 8h11a3 3 0 1 0-3-3" /><path d="M3 12h15a3 3 0 1 1-3 3" /><path d="M3 16h7a2.5 2.5 0 1 1-2.5 2.5" /></>);
      break;
    case "snow":
    case "snowflake":
    case "frost-nova":
    case "divine-frost":
      body = (<><path d="M12 2v20M4 6l16 12M20 6 4 18" /><path d="M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2" /></>);
      break;
    case "heart":
    case "perm-heart":
      body = (<path d="M12 20s-7-4.5-9-9C1.5 7 4 4 7 4c2 0 3.5 1 5 3 1.5-2 3-3 5-3 3 0 5.5 3 4 7-2 4.5-9 9-9 9Z" />);
      break;
    case "heart-cross":
      body = (<><path d="M12 20s-7-4.5-9-9C1.5 7 4 4 7 4c2 0 3.5 1 5 3 1.5-2 3-3 5-3 3 0 5.5 3 4 7-2 4.5-9 9-9 9Z" /><path d="M12 8v5M9.5 10.5h5" /></>);
      break;
    case "charm":
      body = (<><path d="M12 3c3 3 6 4 6 8a6 6 0 0 1-12 0c0-4 3-5 6-8Z" /><circle cx="12" cy="11" r="1.6" /></>);
      break;
    case "soul":
      body = (<><path d="M12 3c-4 0-7 3-7 7 0 5 4 11 7 11s7-6 7-11c0-4-3-7-7-7Z" /><circle cx="9.5" cy="10" r="1" /><circle cx="14.5" cy="10" r="1" /></>);
      break;
    case "skull":
      body = (<><path d="M12 3a8 8 0 0 0-8 8c0 3 2 5 4 6v3h8v-3c2-1 4-3 4-6a8 8 0 0 0-8-8Z" /><circle cx="9" cy="11" r="1.6" /><circle cx="15" cy="11" r="1.6" /><path d="M11 20h2" /></>);
      break;
    case "mark":
      body = (<><circle cx="12" cy="12" r="8" /><path d="M12 8v8M8 12h8" /></>);
      break;
    case "blood":
      body = (<><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z" /><path d="M9 14a3 3 0 0 0 3 3" /></>);
      break;
    case "sun":
      body = (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" /></>);
      break;
    case "divine-forge":
      body = (<><path d="M12 2c1 4-3 5-3 9a5 5 0 0 0 10 0c0-2-1-3-2-4 0 2-1 3-2 3 1-3-1-6-3-8Z" /><path d="M4 21h16" /></>);
      break;
    case "divine-aegis":
      body = (<><path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z" /><path d="M12 8v8M8 12h8" /></>);
      break;
    case "relic-heart":
      body = (<><path d="M12 20s-7-4.5-9-9C1.5 7 4 4 7 4c2 0 3.5 1 5 3 1.5-2 3-3 5-3 3 0 5.5 3 4 7-2 4.5-9 9-9 9Z" /><path d="M9 11h6" /></>);
      break;
    case "relic-ring":
      body = (<><circle cx="12" cy="15" r="6" /><path d="m9 9 3-6 3 6" /><path d="M12 3v3" /></>);
      break;
    case "relic-boot":
      body = (<><path d="M7 3h5v9l5 3c2 1 3 2 3 4v2H7v-3h6l-4-3V3Z" /></>);
      break;
    case "relic-eye":
      body = (<><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>);
      break;
    case "relic-shard":
      body = (<><path d="m12 2 6 7-6 13L6 9l6-7Z" /><path d="M6 9h12M12 2v20" /></>);
      break;
    case "relic-coin":
    case "perm-coin":
    case "coin":
      body = (<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5.5" /><path d="M12 9v6M10.5 10.5h3a1.5 1.5 0 0 1 0 3h-3" /></>);
      break;
    case "relic-feather":
      body = (<><path d="M20 4c-8 0-14 5-14 12v4h4c7 0 12-6 12-14V4Z" /><path d="M6 20 16 10" /><path d="M10 14h4" /></>);
      break;
    case "relic-crown":
      body = (<><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8Z" /><path d="M5 19h14" /></>);
      break;
    case "relic-horn":
      body = (<><path d="M4 20c0-8 6-14 16-16-2 10-8 16-16 16Z" /><path d="M4 20c2-2 4-3 7-4" /></>);
      break;
    case "relic-scale":
      body = (<><path d="M12 3v18" /><path d="M5 7h14" /><path d="M5 7 2 13a3 3 0 0 0 6 0L5 7Z" /><path d="M19 7l-3 6a3 3 0 0 0 6 0l-3-6Z" /></>);
      break;
    case "perm-sword":
      body = (<><path d="M14.5 3.5 20 3l-.5 5.5L9 19l-4-4L14.5 3.5Z" /><path d="m3 21 3-3" /></>);
      break;
    case "perm-potion":
    case "potion":
      body = (<><path d="M10 3h4" /><path d="M11 3v5l-5 9a3 3 0 0 0 3 4h6a3 3 0 0 0 3-4l-5-9V3" /><path d="M8 14h8" /></>);
      break;
    case "perm-eye":
      body = (<><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>);
      break;
    case "chest":
      body = (<><rect x="3" y="8" width="18" height="12" rx="1" /><path d="M3 12h18" /><path d="M12 8v12" /><path d="M8 8c0-2 1.8-3 4-3s4 1 4 3" /></>);
      break;
    case "bag":
      body = (<><path d="M6 8h12l1 13H5L6 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></>);
      break;
    case "map":
      body = (<><path d="m9 4 6 2 6-2v14l-6 2-6-2-6 2V6l6-2Z" /><path d="M9 4v14M15 6v14" /></>);
      break;
    case "gear":
      body = (<><circle cx="12" cy="12" r="3.2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" /></>);
      break;
    case "pause":
      body = (<><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></>);
      break;
    case "play":
      body = (<path d="M7 4l13 8-13 8V4Z" />);
      break;
    case "close":
      body = (<path d="M6 6l12 12M18 6 6 18" />);
      break;
    case "skull-boss":
      body = (<><path d="M12 3a8 8 0 0 0-8 8c0 3 2 5 4 6v3h8v-3c2-1 4-3 4-6a8 8 0 0 0-8-8Z" /><circle cx="9" cy="11" r="1.6" /><circle cx="15" cy="11" r="1.6" /></>);
      break;
    default:
      body = (<><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z" /></>);
  }
  return <svg {...common}>{body}</svg>;
}

const TOUCH_CONTROL_KEY = "olympus_touch_controls_v1";

function deviceHasTouchInput(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  return navigator.maxTouchPoints > 0 || !!window.matchMedia?.("(any-pointer: coarse)").matches;
}

function loadTouchControlPreference(): boolean {
  try {
    const saved = localStorage.getItem(TOUCH_CONTROL_KEY);
    if (saved === "on") return true;
    if (saved === "off") return false;
  } catch {
    // Storage can be disabled; fall back to the device's declared input.
  }
  return deviceHasTouchInput();
}

// ---------------- App ----------------
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<Game | null>(null);
  const [ui, setUi] = useState<UISnapshot | null>(null);
  const [touchControlsEnabled, setTouchControlsEnabled] = useState(loadTouchControlPreference);
  const updateTouchControls = (enabled: boolean) => {
    setTouchControlsEnabled(enabled);
    try {
      localStorage.setItem(TOUCH_CONTROL_KEY, enabled ? "on" : "off");
    } catch {
      // The session preference still applies if storage is unavailable.
    }
  };

  useEffect(() => {
    if (!canvasRef.current) return;
    const game = new Game(canvasRef.current);
    gameRef.current = game;
    (window as unknown as { __OLYMPUS__?: Game }).__OLYMPUS__ = game;
    setUi(game.getUI());
    const unsub = game.subscribe(() => setUi(game.getUI()));
    return () => {
      unsub();
      game.destroy();
      gameRef.current = null;
      delete (window as unknown as { __OLYMPUS__?: Game }).__OLYMPUS__;
    };
  }, []);

  // atalhos de teclado dos overlays
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (!g) return;
      const ov = g.getUI().overlay;
      if (ov === "reward" && ["Digit1", "Digit2", "Digit3"].includes(e.code)) {
        g.chooseReward(parseInt(e.code.slice(-1), 10) - 1);
      }
      if (ov === "dialog" && (e.code === "Enter" || e.code === "Space" || e.code === "KeyE")) {
        g.setOverlay(null);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const game = gameRef.current;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#05040a] text-[#ece4d2]">
      <canvas ref={canvasRef} className="game-canvas" />
      {ui && game && ui.screen === "menu" && <MainMenu game={game} ui={ui} />}
      {ui && game && ui.screen === "game" && <GameHUD game={game} ui={ui} touchControlsEnabled={touchControlsEnabled} />}
      {ui && game && <OverlayLayer game={game} ui={ui} touchControlsEnabled={touchControlsEnabled} onTouchControlsChange={updateTouchControls} />}
      {ui?.transitioning && <TransitionOverlay ui={ui} />}
    </div>
  );
}

// ---------------- Menu Principal ----------------
function MainMenu({ game, ui }: { game: Game; ui: UISnapshot }) {
  const hasRun = !!game.save.run;
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-between overflow-y-auto oly-scroll bg-gradient-to-b from-black/30 via-transparent to-black/70 px-4 py-8">
      <div className="mt-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.5em] text-amber-200/70 anim-fade">
        <span className="h-px w-10 bg-amber-200/40" />
        Uma tragédia em quatro atos
        <span className="h-px w-10 bg-amber-200/40" />
      </div>

      <div className="flex flex-col items-center text-center anim-slide-up">
        <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-amber-300/40 bg-black/40 shadow-[0_0_50px_rgba(244,217,139,0.25)] anim-float">
          <Icon name="divine-flame" size={46} className="text-amber-300 anim-flicker" />
        </div>
        <h1 className="font-display oly-title-gradient text-[clamp(2.6rem,9vw,6.5rem)] font-black leading-[0.95] tracking-[0.08em] anim-title-glow">
          OLYMPUS
        </h1>
        <div className="mt-1 font-display text-[clamp(0.9rem,2.6vw,1.6rem)] font-bold tracking-[0.55em] text-[#e8d8b0]">
          FALL OF THE GODS
        </div>
        <div className="mt-2 text-sm font-semibold uppercase tracking-[0.42em] text-amber-200/70">
          Olimpo: A Queda dos Deuses
        </div>
        <div className="mt-2 rounded-full border border-amber-200/20 bg-black/30 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.3em] text-amber-100/70">
          OLYMPUS 0.2.1: DIVINE ART
        </div>
        <p className="mt-4 max-w-xl text-balance text-[15px] leading-relaxed text-[#cfc4ac]/90">
          Action roguelite dark fantasy inspirado nos grandes do gênero. Escape do Tártaro, atravesse
          o Labirinto, o Santuário Profanado e o Olimpo corrompido — e mate os quatro deuses que
          você um dia chamou de protetores.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-amber-100/80">
          {["4 Chefes Únicos", "8 Fases + 4 Lojas", "8 Armas", "23 Bênçãos", "12 Inimigos", "Builds Elementais"].map((t) => (
            <span key={t} className="oly-chip rounded-full px-3 py-1">{t}</span>
          ))}
        </div>
      </div>

      <div className="mb-2 flex w-full max-w-md flex-col items-center gap-3 anim-slide-up">
        <button
          className="oly-btn oly-btn-primary w-full rounded-md px-8 py-4 text-xl font-extrabold uppercase anim-pulse-ring"
          onClick={() => game.startNewGame()}
        >
          ⚔ Nova Tentativa
        </button>
        {hasRun && (
          <button className="oly-btn w-full rounded-md px-8 py-3 text-lg font-bold uppercase" onClick={() => game.continueGame()}>
            ▶ Continuar Tentativa
            <span className="ml-2 text-xs font-semibold normal-case tracking-normal text-amber-200/70">
              ({NODES[game.save.run!.node]?.name})
            </span>
          </button>
        )}
        <div className="grid w-full grid-cols-2 gap-3">
          <button className="oly-btn rounded-md px-4 py-2.5 text-sm font-bold uppercase" onClick={() => game.openControls()}>
            Controles
          </button>
          <button className="oly-btn rounded-md px-4 py-2.5 text-sm font-bold uppercase" onClick={() => game.openSettings()}>
            Configurações
          </button>
        </div>
        <div className="mt-1 flex items-center gap-4 text-xs text-amber-100/70">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="relic-shard" size={15} className="text-purple-300" /> Essência Divina: <b className="text-purple-200">{ui.essence}</b>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="skull" size={15} className="text-red-300" /> Vitórias: <b>{game.save.stats.victories}</b>
          </span>
          {game.save.best.bosses > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Icon name="skull-boss" size={15} className="text-amber-300" /> Recorde: <b>{game.save.best.bosses}/4 chefes</b>
            </span>
          )}
        </div>
        <div className="text-[10px] uppercase tracking-[0.3em] text-white/35">
          Progresso salvo localmente · Canvas 2D · Recomendado: teclado + mouse
        </div>
      </div>
    </div>
  );
}

// ---------------- HUD ----------------
function GameHUD({ game, ui, touchControlsEnabled }: { game: Game; ui: UISnapshot; touchControlsEnabled: boolean }) {
  const [banner, setBanner] = useState<{ name: string; title: string } | null>(null);
  const bossName = ui.boss?.name;
  useEffect(() => {
    if (bossName) {
      setBanner({ name: bossName, title: ui.boss?.title || "" });
      const t = setTimeout(() => setBanner(null), 2900);
      return () => clearTimeout(t);
    }
  }, [bossName]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none">
      {/* topo */}
      <div className="flex items-start justify-between gap-2 p-2 sm:p-3">
        {/* vida + recursos */}
        <div className="w-[38vw] max-w-[260px] min-w-[158px]">
          <div className="mb-0.5 flex items-end justify-between">
            <span className="font-display text-[11px] font-bold tracking-[0.3em] text-amber-200/90">ASTERION</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-white/50">{ui.region.split("—")[0]}</span>
          </div>
          <div className="hud-bar h-5 rounded-[3px] bg-[#1a060a]">
            <div
              className="fill rounded-[3px] bg-gradient-to-b from-[#ff6a6a] via-[#c02030] to-[#7c1220]"
              style={{ width: `${(ui.hp / ui.maxHp) * 100}%` }}
            />
            {ui.shield > 0 && (
              <div className="absolute inset-y-0 left-0 rounded-[3px] bg-gradient-to-b from-[#bfeaff]/80 to-[#3f8fd8]/70" style={{ width: `${Math.min(100, (ui.shield / ui.maxHp) * 100)}%` }} />
            )}
            <div className="absolute inset-0 flex items-center justify-center text-[12px] font-bold tracking-wider text-white [text-shadow:0_1px_2px_#000]">
              {ui.hp} / {ui.maxHp}{ui.shield > 0 ? <span className="ml-1 text-sky-200">+{ui.shield}</span> : null}
            </div>
          </div>
          {/* poção / dodge / divina */}
          <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2">
            <button
              className="pointer-events-auto relative flex h-9 w-9 items-center justify-center rounded-md border border-red-300/40 bg-black/55 text-red-300 transition hover:brightness-125"
              onClick={() => game.touchAction("potion")}
              title="Poção (R)"
            >
              <Icon name="potion" size={20} />
              <span className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-amber-200/60 bg-[#241809] px-1 text-[11px] font-bold text-amber-200">{ui.potions}</span>
              <span className="absolute -left-1 -top-1 rounded bg-black/70 px-1 text-[9px] font-bold text-white/70">R</span>
            </button>
            <div className="relative h-9 w-9 overflow-hidden rounded-md border border-sky-300/40 bg-black/55 text-sky-200" title="Esquiva (Espaço)">
              <div className="absolute bottom-0 left-0 w-full bg-sky-400/25" style={{ height: `${ui.dodgeReady * 100}%` }} />
              <div className="relative flex h-full items-center justify-center"><Icon name="dash" size={18} /></div>
              <span className="absolute -left-1 -top-1 rounded bg-black/70 px-1 text-[9px] font-bold text-white/70">␣</span>
            </div>
            <button
              className="pointer-events-auto relative flex h-9 w-9 items-center justify-center rounded-md border border-purple-300/40 bg-black/55 text-purple-200 transition hover:brightness-125"
              onClick={() => game.touchAction("divine")}
              title={`${ui.divineName} (F)`}
            >
              <Icon name={ui.divineIcon} size={20} />
              {ui.divineCd > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-[12px] font-bold">
                  {ui.divineCd.toFixed(1)}
                </div>
              )}
              <span className="absolute -left-1 -top-1 rounded bg-black/70 px-1 text-[9px] font-bold text-white/70">F</span>
            </button>
            <div className="ml-1 hidden flex-col leading-tight min-[420px]:flex">
              <span className="text-[10px] font-bold uppercase tracking-widest text-purple-200/90">{ui.divineName}</span>
              <span className="text-[10px] text-white/50">{ui.divineCd > 0 ? "Recarregando..." : "Pronto"}</span>
            </div>
          </div>
        </div>

        {/* centro: progresso (em chefe, o nome fica na barra do chefe / banner) */}
        <div className="hidden min-w-0 flex-1 flex-col items-center px-2 md:flex">
          <div className="text-[10px] font-bold uppercase tracking-[0.34em] text-amber-200/75">{ui.region}</div>
          {!ui.boss && <div className="font-display truncate text-center text-[17px] font-bold tracking-[0.12em] text-[#f0e2bd] [text-shadow:0_2px_10px_#000]">{ui.nodeName}</div>}
          <div className="mt-0.5 max-w-[420px] truncate text-[11px] font-semibold text-emerald-200/85">◈ {ui.objective}</div>
          <div className="mt-1 flex items-center gap-1">
            {NODES.map((n, i) => {
              const reached = i <= ui.nodeIndex || (ui.nodeIndex === -1 && false);
              const isBoss = n.kind === "boss";
              return (
                <div
                  key={n.id}
                  title={n.name}
                  className={`h-1.5 rounded-full transition-all ${i === ui.nodeIndex ? "w-5 bg-amber-300" : isBoss ? "w-2.5 rotate-45 rounded-[1px]" : "w-2.5"} ${reached ? (isBoss ? "bg-red-400" : "bg-amber-200/80") : "bg-white/18"}`}
                />
              );
            })}
          </div>
        </div>

        {/* direita: economy + menus */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            <span className="oly-chip flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold text-amber-200">
              <Icon name="coin" size={16} className="text-amber-300" /> {ui.gold}
            </span>
            <span className="oly-chip hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold text-purple-200 min-[480px]:inline-flex">
              <Icon name="relic-shard" size={15} className="text-purple-300" /> {ui.essence}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="oly-chip hidden rounded-full px-2.5 py-1 text-[12px] font-bold text-white/80 sm:inline">⏱ {formatTime(ui.runStats.time)}</span>
            <HudBtn icon="bag" label="Equipamentos (Tab)" onClick={() => game.setOverlay("inventory")} />
            <HudBtn icon="map" label="Mapa (M)" onClick={() => game.setOverlay("map")} />
            <HudBtn icon="gear" label="Configurações" onClick={() => game.openSettings()} />
            <HudBtn icon="pause" label="Pausar (Esc)" onClick={() => game.setOverlay("pause")} />
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-widest text-white/45 sm:hidden">{ui.nodeName}</div>
        </div>
      </div>

      {/* barra do chefe */}
      {ui.boss && (
        <div className="absolute left-1/2 top-[86px] w-[min(720px,90vw)] -translate-x-1/2 sm:top-[92px]">
          <div className="mb-0.5 text-center">
            <span className="font-display text-[15px] font-black uppercase tracking-[0.22em] text-red-100 [text-shadow:0_2px_12px_#000,0_0_24px_rgba(224,56,76,0.5)] sm:text-lg">{ui.boss.name}</span>
            <span className="ml-2 text-[10px] font-bold uppercase tracking-[0.3em] text-amber-300/80">{ui.boss.title}</span>
          </div>
          <div className="hud-bar h-[14px] rounded-[3px] bg-[#18040a]">
            <div className="fill rounded-[3px] bg-gradient-to-b from-[#ff8a8a] via-[#c01830] to-[#5a0a18]" style={{ width: `${(ui.boss.hp / ui.boss.maxHp) * 100}%` }} />
            <div className="absolute inset-0 rounded-[3px] shadow-[inset_0_0_12px_rgba(0,0,0,0.6)]" />
          </div>
          <div className="mt-0.5 flex justify-center gap-1">
            {Array.from({ length: ui.boss.phases }).map((_, i) => (
              <span key={i} className={`h-1 w-8 rounded-full ${i < ui.boss!.phase ? "bg-red-400" : "bg-white/15"}`} />
            ))}
          </div>
        </div>
      )}

      {/* banner de introdução do chefe */}
      {banner && (
        <div key={banner.name} className="absolute left-1/2 top-[30%] w-full -translate-x-1/2 px-4 text-center">
          <div className="anim-boss-in font-display text-[clamp(1.8rem,6vw,4rem)] font-black uppercase tracking-[0.18em] text-[#ffe9c4] [text-shadow:0_0_40px_rgba(224,56,76,0.6),0_6px_24px_#000]">
            {banner.name}
          </div>
          <div className="anim-fade mt-1 text-[clamp(0.7rem,2vw,1rem)] font-bold uppercase tracking-[0.5em] text-red-200/90">{banner.title}</div>
          <div className="oly-shimmer-line mx-auto mt-3 h-[2px] w-64" />
        </div>
      )}

      {/* toast */}
      <div className="absolute left-1/2 top-[150px] flex w-[min(560px,92vw)] -translate-x-1/2 flex-col items-center gap-1.5">
        {ui.toasts.slice(-3).map((t) => (
          <div key={t.id} className="anim-toast oly-panel-dark w-fit max-w-full rounded-md px-4 py-1.5 text-center">
            <div className="font-display text-[14px] font-bold tracking-wide" style={{ color: t.color || "#f4d98b" }}>{t.text}</div>
            {t.sub && <div className="text-[12px] leading-snug text-white/75">{t.sub}</div>}
          </div>
        ))}
      </div>

      {/* prompt de interação */}
      {ui.prompt && !ui.boss && (
        <div key={ui.prompt} className="absolute bottom-[104px] left-1/2 -translate-x-1/2 sm:bottom-[86px]">
          <div className="anim-pop oly-panel flex items-center gap-2 rounded-md px-4 py-2">
            <span className="key-cap">E</span>
            <span className="font-display text-[14px] font-bold tracking-wide text-amber-100">{ui.prompt.replace(/^E · /, "")}</span>
          </div>
        </div>
      )}

      {/* armas equipadas */}
      <div className="absolute bottom-2 left-2 flex gap-2 sm:bottom-3 sm:left-3">
        {ui.weapons.map((w, i) => (
          <div
            key={i}
            className={`relative w-[126px] overflow-hidden rounded-md border bg-black/55 p-1 backdrop-blur-[2px] transition sm:w-[152px] ${i === ui.active ? "border-amber-300/80 shadow-[0_0_18px_rgba(244,217,139,0.25)]" : "border-white/15 opacity-80"}`}
          >
            <div className="flex items-center gap-1.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-white/15 bg-gradient-to-b from-[#2a2138] to-[#140e20]" style={{ color: weaponColor(w.id) }}>
                <Icon name={w.icon} size={22} />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-[11px] font-bold leading-tight text-amber-50">{w.name}{w.level > 0 && <span className="ml-1 text-amber-300">+{w.level}</span>}</div>
                <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: weaponColor(w.id) }}>{elementLabel(w.element)}</div>
              </div>
            </div>
            <div className="mt-1 truncate text-[9px] text-white/55">{w.specialName}{w.specialCd > 0 ? ` · ${w.specialCd.toFixed(1)}s` : ""}</div>
            {i === ui.active && <div className="absolute right-1 top-1 rounded bg-amber-300 px-1 text-[9px] font-black text-black">ATIVA</div>}
            {i === 1 && <div className="absolute left-1 top-1 rounded bg-black/70 px-1 text-[9px] font-bold text-white/60">Q</div>}
          </div>
        ))}
      </div>

      {/* dica de controles desktop */}
      <div className="absolute bottom-2 right-3 hidden rounded-md bg-black/40 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-white/55 lg:block">
        WASD mover · Mouse atacar · <span className="text-amber-200/80">Espaço</span> esquivar · <span className="text-amber-200/80">Q</span> trocar · <span className="text-amber-200/80">E</span> interagir · <span className="text-amber-200/80">R</span> poção · <span className="text-amber-200/80">F</span> divina
      </div>

      {touchControlsEnabled && <TouchControls game={game} />}
    </div>
  );
}

function HudBtn({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-md border border-amber-200/30 bg-black/55 text-amber-100/90 transition hover:border-amber-200/70 hover:bg-[#2a1d10] hover:text-amber-200"
    >
      <Icon name={icon} size={18} />
    </button>
  );
}

function weaponColor(id: string): string {
  return WEAPONS[id]?.color || "#e8d8b0";
}
function elementLabel(el: string): string {
  return { physical: "Físico", fire: "Fogo", poison: "Veneno", lightning: "Raio", ice: "Gelo", water: "Água", shadow: "Sombra" }[el] || el;
}

// ---------------- Touch controls ----------------
function TouchControls({ game }: { game: Game }) {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const pid = useRef<number | null>(null);

  const handleJoy = (e: React.PointerEvent) => {
    const el = joyRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = r.width / 2;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    setKnob({ x: dx, y: dy });
    game.setTouchMove(dx / max, dy / max);
  };

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-4">
      <div
        ref={joyRef}
        className="pointer-events-auto relative h-28 w-28 touch-none rounded-full border border-amber-200/30 bg-black/40"
        onPointerDown={(e) => { pid.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); handleJoy(e); }}
        onPointerMove={(e) => { if (pid.current === e.pointerId) handleJoy(e); }}
        onPointerUp={() => { pid.current = null; setKnob({ x: 0, y: 0 }); game.setTouchMove(0, 0); }}
        onPointerCancel={() => { pid.current = null; setKnob({ x: 0, y: 0 }); game.setTouchMove(0, 0); }}
      >
        <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200/50 bg-amber-200/20" style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }} />
      </div>
      <div className="pointer-events-auto grid grid-cols-3 gap-2">
        <TouchBtn label="E" icon="map" onPress={() => game.touchAction("interact")} />
        <TouchBtn label="F" icon="divine-flame" onPress={() => game.touchAction("divine")} />
        <TouchBtn label="R" icon="potion" onPress={() => game.touchAction("potion")} />
        <TouchBtn label="Esq" icon="dash" onPress={() => game.touchAction("dodge")} />
        <TouchBtn label="Atk" icon="sword" big onPress={() => game.touchAction("attack")} />
        <TouchBtn label="Esp" icon="shield" onPress={() => game.touchAction("special")} />
      </div>
    </div>
  );
}
function TouchBtn({ label, icon, onPress, big }: { label: string; icon: string; onPress: () => void; big?: boolean }) {
  return (
    <button
      className={`touch-btn ${big ? "h-20 w-20" : "h-14 w-14"} flex-col gap-0.5`}
      onPointerDown={(e) => { e.preventDefault(); onPress(); }}
    >
      <Icon name={icon} size={big ? 30 : 22} />
      <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">{label}</span>
    </button>
  );
}

// ---------------- Camada de overlays ----------------
function OverlayLayer({ game, ui, touchControlsEnabled, onTouchControlsChange }: { game: Game; ui: UISnapshot; touchControlsEnabled: boolean; onTouchControlsChange: (enabled: boolean) => void }) {
  const o = ui.overlay;
  if (o === "pause") return <PauseOverlay game={game} ui={ui} />;
  if (o === "inventory") return <InventoryOverlay ui={ui} />;
  if (o === "map") return <MapOverlay ui={ui} game={game} />;
  if (o === "settings") return <SettingsOverlay game={game} ui={ui} touchControlsEnabled={touchControlsEnabled} onTouchControlsChange={onTouchControlsChange} />;
  if (o === "controls") return <ControlsOverlay />;
  if (o === "reward") return <RewardOverlay game={game} ui={ui} />;
  if (o === "shop") return <ShopOverlay game={game} ui={ui} />;
  if (o === "sanctuary") return <SanctuaryOverlay game={game} ui={ui} />;
  if (o === "death" && ui.death) return <DeathOverlay game={game} ui={ui} />;
  if (o === "victory" && ui.victory) return <VictoryOverlay game={game} ui={ui} />;
  if (o === "dialog" && ui.dialog) return <DialogOverlay game={game} ui={ui} />;
  return null;
}

function Shell({ children, wide, onClose }: { children: React.ReactNode; wide?: boolean; onClose?: () => void }) {
  return (
    <div className="anim-fade fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/72 p-3 backdrop-blur-[3px] sm:p-6" onPointerDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div className={`oly-panel anim-slide-up relative my-auto w-full rounded-lg ${wide ? "max-w-5xl" : "max-w-2xl"} max-h-[92vh] overflow-y-auto oly-scroll`}>
        {onClose && (
          <button onClick={onClose} className="oly-btn absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-md" aria-label="Fechar">
            <Icon name="close" size={18} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

// ---------------- Pause ----------------
function PauseOverlay({ game, ui }: { game: Game; ui: UISnapshot }) {
  return (
    <Shell>
      <div className="p-6 sm:p-8">
        <h2 className="font-display text-center text-3xl font-black tracking-[0.25em] text-gold">PAUSADO</h2>
        <div className="oly-shimmer-line mx-auto my-4 h-[2px] w-48" />
        <div className="mx-auto grid max-w-sm gap-2.5">
          <button className="oly-btn oly-btn-primary rounded-md px-6 py-3 text-lg font-bold uppercase" onClick={() => game.setOverlay(null)}>
            <span className="inline-flex items-center gap-2"><Icon name="play" size={18} /> Retomar</span>
          </button>
          <button className="oly-btn rounded-md px-6 py-2.5 font-bold uppercase" onClick={() => game.setOverlay("inventory")}>Equipamentos & Build (Tab)</button>
          <button className="oly-btn rounded-md px-6 py-2.5 font-bold uppercase" onClick={() => game.setOverlay("map")}>Mapa da Campanha (M)</button>
          <div className="grid grid-cols-2 gap-2.5">
            <button className="oly-btn rounded-md px-4 py-2.5 text-sm font-bold uppercase" onClick={() => game.openSettings()}>Configurações</button>
            <button className="oly-btn rounded-md px-4 py-2.5 text-sm font-bold uppercase" onClick={() => game.openControls()}>Controles</button>
          </div>
          <button
            className="oly-btn oly-btn-danger rounded-md px-6 py-2.5 text-sm font-bold uppercase"
            onClick={() => { game.save.run = null; game.persist(); game.gotoSanctuary(); }}
          >
            Abandonar tentativa → Santuário
          </button>
          <button className="oly-btn rounded-md px-6 py-2 text-xs font-bold uppercase tracking-widest opacity-80" onClick={() => game.toMenu()}>
            Salvar e voltar ao Menu
          </button>
        </div>
        <div className="mt-5 text-center text-[11px] uppercase tracking-[0.3em] text-white/40">
          {ui.nodeName} · {formatTime(ui.runStats.time)}
        </div>
      </div>
    </Shell>
  );
}

// ---------------- Inventário / Build ----------------
function InventoryOverlay({ ui }: { ui: UISnapshot }) {
  const s = ui.playerStats;
  return (
    <Shell wide onClose={() => { /* Esc fecha via engine */ }}>
      <div className="p-5 sm:p-7">
        <h2 className="font-display text-2xl font-black tracking-[0.2em] text-gold">EQUIPAMENTOS & BUILD</h2>
        <p className="text-sm text-white/60">Atributos calculados com armas, bênçãos, relíquias e progressão permanente.</p>
        <div className="oly-shimmer-line my-3 h-[2px] w-full" />

        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-[0.3em] text-amber-200/90">Atributos</h3>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              <Stat label="Vida máxima" value={`${ui.maxHp}`} />
              <Stat label="Dano" value={`${Math.round((s?.damageMult || 1) * 100)}%`} />
              <Stat label="Vel. ataque" value={`${Math.round((s?.attackSpeed || 1) * 100)}%`} />
              <Stat label="Crítico" value={`${Math.round((s?.critChance || 0.1) * 100)}%`} accent="text-amber-300" />
              <Stat label="Dano crítico" value={`×${(s?.critMult || 1.5).toFixed(2)}`} accent="text-amber-300" />
              <Stat label="Armadura" value={`${s?.armor || 0}`} />
              <Stat label="Movimento" value={`${Math.round(s?.speed || 232)}`} />
              <Stat label="Cura" value={`${Math.round((s?.healMult || 1) * 100)}%`} accent="text-emerald-300" />
              <Stat label="Recarga esquiva" value={`${Math.round((s?.dodgeCdMult || 1) * 100)}%`} />
              <Stat label="Repulsão" value={`${Math.round((s?.knockMult || 1) * 100)}%`} />
              <Stat label="Poções" value={`${ui.potions}/${ui.maxPotions}`} accent="text-red-300" />
              <Stat label="Ouro" value={`${ui.gold}`} accent="text-amber-300" />
            </div>

            <h3 className="mb-2 mt-4 font-display text-sm font-bold uppercase tracking-[0.3em] text-amber-200/90">Armas equipadas</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {ui.weapons.map((w, i) => (
                <div key={i} className="rounded-md border border-amber-200/25 bg-black/40 p-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded border border-white/15 bg-[#1c1530]" style={{ color: weaponColor(w.id) }}><Icon name={w.icon} size={24} /></span>
                    <div>
                      <div className="font-display text-[13px] font-bold text-amber-50">{w.name} {w.level > 0 && <span className="text-amber-300">+{w.level}</span>}</div>
                      <div className="text-[11px] font-semibold" style={{ color: weaponColor(w.id) }}>{elementLabel(w.element)} · Slot {i + 1}</div>
                    </div>
                  </div>
                  <div className="mt-1.5 text-[11px] leading-snug text-white/65">{WEAPONS[w.id]?.desc}</div>
                  <div className="mt-1 text-[11px] text-sky-200/90">Especial: {w.specialName} — {WEAPONS[w.id]?.special.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-[0.3em] text-amber-200/90">
              Bênçãos ({ui.blessings.length})
            </h3>
            {ui.blessings.length === 0 && <p className="rounded border border-white/10 bg-black/30 p-3 text-[13px] text-white/50">Nenhuma bênção ainda. Vença encontros e chefes ou compre com Caronte.</p>}
            <div className="grid max-h-[280px] gap-1.5 overflow-y-auto oly-scroll pr-1">
              {ui.blessings.map((b) => (
                <div key={b.id} className={`flex items-start gap-2 rounded-md border bg-black/35 p-2 rarity-${b.rarity}`} style={{ ["--rar" as string]: rarityColor(b.rarity) }}>
                  <span className="mt-0.5" style={{ color: rarityColor(b.rarity) }}><Icon name={b.icon} size={20} /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-[13px] font-bold" style={{ color: rarityColor(b.rarity) }}>{b.name}</span>
                      <span className="rounded bg-white/10 px-1.5 text-[9px] font-bold uppercase tracking-widest text-white/70">{b.god}</span>
                      <span className="flex gap-0.5">{Array.from({ length: BLESSINGS[b.id]?.maxRank || 1 }).map((_, i) => <i key={i} className={`h-1.5 w-1.5 rounded-full ${i < b.rank ? "bg-amber-300" : "bg-white/15"}`} />)}</span>
                    </div>
                    <div className="text-[11.5px] leading-snug text-white/70">{b.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="mb-2 mt-4 font-display text-sm font-bold uppercase tracking-[0.3em] text-amber-200/90">
              Relíquias ({ui.relics.length})
            </h3>
            {ui.relics.length === 0 && <p className="rounded border border-white/10 bg-black/30 p-3 text-[13px] text-white/50">Nenhuma relíquia. Baús dourados e lojas as contêm.</p>}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {ui.relics.map((r) => (
                <div key={r.id} className={`flex items-center gap-2 rounded-md border bg-black/35 p-2 rarity-${r.rarity}`}>
                  <span style={{ color: rarityColor(r.rarity) }}><Icon name={r.icon} size={20} /></span>
                  <div className="min-w-0">
                    <div className="truncate font-display text-[12.5px] font-bold" style={{ color: rarityColor(r.rarity) }}>{r.name}</div>
                    <div className="text-[10.5px] leading-snug text-white/65">{r.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 text-center text-[11px] uppercase tracking-[0.3em] text-white/40">Tab / I / Esc para fechar</div>
      </div>
    </Shell>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded border border-white/10 bg-black/35 px-2 py-1.5">
      <div className="text-[9.5px] font-bold uppercase tracking-widest text-white/45">{label}</div>
      <div className={`text-[15px] font-bold ${accent || "text-white/90"}`}>{value}</div>
    </div>
  );
}

function rarityColor(r: string): string {
  return { common: "#cfc8b8", rare: "#5bb8ff", epic: "#c77dff", legendary: "#ffc94d" }[r] || "#cfc8b8";
}

// ---------------- Mapa da campanha ----------------
function MapOverlay({ ui, game }: { ui: UISnapshot; game: Game }) {
  const bosses = game.run?.bosses || [];
  return (
    <Shell wide onClose={() => game.setOverlay(null)}>
      <div className="p-5 sm:p-7">
        <h2 className="font-display text-2xl font-black tracking-[0.2em] text-gold">JORNADA DO GUERREIRO</h2>
        <p className="text-sm text-white/60">Estrutura da campanha: exploração → loja → exploração → chefe, por quatro capítulos.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((ch) => {
            const nodes = NODES.filter((n) => n.chapter === ch);
            const chNames = ["Tártaro", "Labirinto de Creta", "Santuário Profanado", "Olimpo Corrompido"];
            const chColors = ["#ff7a2f", "#d8a94e", "#4fe3a1", "#ffd75e"];
            return (
              <div key={ch} className="rounded-lg border bg-black/35 p-3" style={{ borderColor: chColors[ch] + "55" }}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-3 w-3 rotate-45" style={{ background: chColors[ch] }} />
                  <h3 className="font-display text-[15px] font-black tracking-[0.18em]" style={{ color: chColors[ch] }}>
                    CAPÍTULO {["I", "II", "III", "IV"][ch]} — {chNames[ch]}
                  </h3>
                </div>
                <div className="grid gap-1.5">
                  {nodes.map((n) => {
                    const isCurrent = n.index === ui.nodeIndex;
                    const isBossDead = n.boss && bosses.includes(n.boss);
                    const reached = n.index < ui.nodeIndex || isCurrent || isBossDead;
                    return (
                      <div key={n.id} className={`flex items-center gap-2 rounded border px-2.5 py-1.5 text-[12.5px] ${isCurrent ? "border-amber-300/70 bg-amber-300/10" : "border-white/10 bg-black/25"} ${reached ? "text-white/90" : "text-white/45"}`}>
                        <span className="w-5 text-center">
                          {n.kind === "boss" ? <Icon name="skull-boss" size={17} className={isBossDead ? "text-red-400" : "text-red-300/70"} /> : n.kind === "shop" ? <Icon name="coin" size={15} className="text-amber-300/80" /> : <Icon name="map" size={15} />}
                        </span>
                        <span className="flex-1 font-semibold">{n.name}</span>
                        <span className="text-[9.5px] font-bold uppercase tracking-widest text-white/40">{n.subtitle}</span>
                        {isBossDead && <span className="rounded bg-red-500/25 px-1.5 text-[9px] font-black uppercase text-red-200">Abatido</span>}
                        {isCurrent && <span className="anim-pulse-ring rounded bg-amber-300 px-1.5 text-[9px] font-black uppercase text-black">Aqui</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 rounded-md border border-purple-300/25 bg-purple-950/30 p-3 text-[12.5px] leading-relaxed text-purple-100/85">
          <b className="text-purple-200">Dica de build:</b> combine elementos — <b>Água + Raio</b> gera descarga extra, <b>Água + Gelo</b> congela mais rápido,
          <b> Fogo + Veneno</b> causa combustão tóxica. Bênçãos do mesmo deus fortalecem sinergias.
        </div>
      </div>
    </Shell>
  );
}

// ---------------- Settings ----------------
function SettingsOverlay({ game, ui, touchControlsEnabled, onTouchControlsChange }: { game: Game; ui: UISnapshot; touchControlsEnabled: boolean; onTouchControlsChange: (enabled: boolean) => void }) {
  const [confirm, setConfirm] = useState(false);
  const s = ui.settings;
  return (
    <Shell onClose={() => game.setOverlay(null)}>
      <div className="p-6 sm:p-8">
        <h2 className="font-display text-2xl font-black tracking-[0.25em] text-gold">CONFIGURAÇÕES</h2>
        <div className="oly-shimmer-line my-4 h-[2px] w-full" />
        <div className="grid gap-5">
          <Slider label={`Música — ${Math.round(s.music * 100)}%`} value={s.music} onChange={(v) => game.updateSetting("music", v)} />
          <Slider label={`Efeitos sonoros — ${Math.round(s.sfx * 100)}%`} value={s.sfx} onChange={(v) => game.updateSetting("sfx", v)} />
          <Toggle label="Trepidação de tela (screen shake)" checked={s.shake} onChange={(v) => game.updateSetting("shake", v)} />
          <Toggle label="Modo de depuração (F3): hitboxes, FPS, estados" checked={s.debug} onChange={(v) => game.updateSetting("debug", v)} />
          <div className="rounded-md border border-amber-200/20 bg-black/20 p-3">
            <Toggle label="Controles touchscreen" checked={touchControlsEnabled} onChange={onTouchControlsChange} />
            <p className="mt-1 text-[12px] text-white/55">Ativação inicial baseada na capacidade de toque do dispositivo. Esta opção permite substituir a detecção automática; a escolha fica salva neste navegador.</p>
          </div>
          <div className="rounded-md border border-red-400/30 bg-red-950/25 p-3">
            <div className="font-display text-sm font-bold uppercase tracking-widest text-red-200">Zona perigosa</div>
            <p className="mt-1 text-[12.5px] text-white/60">Apaga permanentemente Essência Divina, melhorias, armas desbloqueadas e recordes salvos neste navegador.</p>
            <button
              className={`oly-btn mt-2 rounded px-4 py-2 text-sm font-bold uppercase ${confirm ? "oly-btn-danger anim-pulse-ring" : ""}`}
              onClick={() => {
                if (!confirm) {
                  setConfirm(true);
                  setTimeout(() => setConfirm(false), 3500);
                } else {
                  game.requestResetSave();
                  setConfirm(false);
                }
              }}
            >
              {confirm ? "Clique novamente para CONFIRMAR" : "Apagar todo o progresso salvo"}
            </button>
          </div>
        </div>
      </div>
    </Shell>
  );
}
function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-bold uppercase tracking-widest text-amber-100/85">{label}</span>
      <input type="range" min={0} max={1} step={0.05} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-amber-400" />
    </label>
  );
}
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="flex items-center justify-between gap-3 text-left" onClick={() => onChange(!checked)}>
      <span className="text-[13.5px] font-semibold text-white/85">{label}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full border transition ${checked ? "border-amber-300/70 bg-amber-400/80" : "border-white/20 bg-white/10"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-6" : "left-0.5"}`} />
      </span>
    </button>
  );
}

// ---------------- Controls ----------------
function ControlsOverlay() {
  const rows: [string, string][] = [
    ["W A S D", "Mover o guerreiro (diagonal normalizada)"],
    ["Mouse", "Mirar (a mira converte tela → mundo com a câmera)"],
    ["Clique Esquerdo / J", "Ataque principal da arma"],
    ["Clique Direito / K", "Habilidade especial da arma"],
    ["Espaço", "Esquiva com invulnerabilidade breve"],
    ["E / Enter", "Interagir: portas, baús, Caronte, altar, arsenal"],
    ["Q", "Alternar entre as duas armas equipadas"],
    ["R", "Usar poção de cura (35 pontos)"],
    ["F", "Habilidade divina ativa"],
    ["Tab / I", "Equipamentos e build"],
    ["M", "Mapa da campanha"],
    ["Esc / P", "Pausar / fechar painéis"],
    ["F3", "Modo debug (hitboxes, FPS, estados)"],
  ];
  return (
    <Shell wide>
      <div className="p-6 sm:p-8">
        <h2 className="font-display text-2xl font-black tracking-[0.25em] text-gold">CONTROLES & COMBATE</h2>
        <div className="oly-shimmer-line my-4 h-[2px] w-full" />
        <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center gap-3 border-b border-white/8 py-1.5">
              <span className="key-cap shrink-0 text-[11px]">{k}</span>
              <span className="text-[13.5px] text-white/80">{v}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="rounded-md border border-amber-200/25 bg-black/35 p-3 text-[12.5px] leading-relaxed text-white/75">
            <b className="font-display uppercase tracking-widest text-amber-200">Leitura de ataque</b><br />
            Ataques perigosos exibem <span className="text-red-300">telegraphs</span> no chão: círculos, cones, linhas e áreas.
            Saia da área antes do brilho terminar. Pilares protegem contra projéteis e contra o olhar da Medusa.
          </div>
          <div className="rounded-md border border-purple-300/25 bg-black/35 p-3 text-[12.5px] leading-relaxed text-white/75">
            <b className="font-display uppercase tracking-widest text-purple-200">Gamepad</b><br />
            Analógico esquerdo move, direito mira, R2 ataca, L2 especial, botão inferior (A/✕) esquiva,
            X/□ interage, B/○ poção, Y/△ troca arma, Start pausa.
          </div>
        </div>
      </div>
    </Shell>
  );
}

// ---------------- Reward ----------------
function RewardOverlay({ game, ui }: { game: Game; ui: UISnapshot }) {
  return (
    <Shell>
      <div className="p-6 sm:p-8">
        <h2 className="text-center font-display text-2xl font-black tracking-[0.16em] text-gold">{ui.rewardTitle}</h2>
        <p className="mt-1 text-center text-[13px] text-white/60">Escolha uma oferta — o combate permanece pausado.</p>
        <div className="oly-shimmer-line mx-auto my-4 h-[2px] w-56" />
        <div className="grid gap-3 sm:grid-cols-3">
          {ui.rewardChoices?.map((c, i) => (
            <button
              key={i}
              onClick={() => game.chooseReward(i)}
              className={`oly-panel group flex flex-col items-center rounded-lg border-2 p-4 text-center transition hover:-translate-y-1 hover:brightness-125 rarity-border rarity-${c.rarity} anim-pop`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="mb-2 flex h-16 w-16 items-center justify-center rounded-full border" style={{ color: rarityColor(c.rarity), borderColor: rarityColor(c.rarity) + "88", background: `radial-gradient(circle, ${rarityColor(c.rarity)}22, transparent 70%)` }}>
                <Icon name={c.icon} size={34} />
              </span>
              <span className="font-display text-[15px] font-black leading-tight" style={{ color: rarityColor(c.rarity) }}>{c.name}</span>
              <span className="mt-0.5 rounded px-2 py-0.5 text-[9.5px] font-black uppercase tracking-[0.25em]" style={{ color: rarityColor(c.rarity), background: rarityColor(c.rarity) + "1c" }}>
                {RARITY_LABEL[c.rarity]}
              </span>
              <span className="mt-2 text-[12px] leading-snug text-white/75">{c.desc}</span>
              <span className="mt-3 rounded border border-amber-200/40 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-200 opacity-80 transition group-hover:opacity-100">
                Escolher [{i + 1}]
              </span>
            </button>
          ))}
        </div>
      </div>
    </Shell>
  );
}

// ---------------- Shop ----------------
function ShopOverlay({ game, ui }: { game: Game; ui: UISnapshot }) {
  return (
    <Shell wide onClose={() => game.setOverlay(null)}>
      <div className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-black tracking-[0.2em] text-gold">CARONTE</h2>
            <p className="text-[13px] text-amber-100/70">{ui.shopTitle} — "Até os deuses precisam de ouro, mortal."</p>
          </div>
          <span className="oly-chip flex items-center gap-2 rounded-full px-4 py-1.5 text-lg font-black text-amber-200">
            <Icon name="coin" size={20} className="text-amber-300" /> {ui.shopGold}
          </span>
        </div>
        <div className="oly-shimmer-line my-4 h-[2px] w-full" />
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {ui.shopItems?.map((it, i) => {
            const affordable = ui.shopGold >= it.price;
            return (
              <div key={it.uid} className={`relative flex flex-col rounded-lg border p-3 rarity-${it.rarity}`} style={{ borderColor: it.sold ? "#ffffff22" : rarityColor(it.rarity) + "66", background: "rgba(10,7,18,0.6)" }}>
                <div className="flex items-start gap-2.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#1c1530]" style={{ color: rarityColor(it.rarity) }}>
                    <Icon name={it.kind === "potion" ? "potion" : it.kind === "heal25" ? "heart-cross" : it.kind === "maxhp" ? "perm-heart" : it.kind === "shield" ? "shield-holy" : it.kind === "reroll" ? "gear" : it.kind === "weaponUp" ? "anvil" : it.kind === "weapon" ? WEAPONS[it.ref]?.icon || "sword" : it.kind === "divine" ? DIVINES[it.ref]?.icon || "divine-flame" : RELICS[it.ref]?.icon || BLESSINGS[it.ref]?.icon || "relic-shard"} size={26} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-[14px] font-bold leading-tight" style={{ color: rarityColor(it.rarity) }}>{it.name}</div>
                    <div className="text-[11.5px] leading-snug text-white/65">{it.desc}</div>
                  </div>
                </div>
                <button
                  disabled={it.sold || !affordable}
                  onClick={() => game.buyShop(i)}
                  className={`oly-btn mt-2.5 rounded px-3 py-2 text-[13px] font-black uppercase tracking-wider ${it.sold ? "" : affordable ? "oly-btn-primary" : ""}`}
                >
                  {it.sold ? "Vendido" : affordable ? <span className="inline-flex items-center gap-1.5"><Icon name="coin" size={15} /> {it.price} · Comprar</span> : `Faltam ${it.price - ui.shopGold} moedas`}
                </button>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-center text-[11px] uppercase tracking-[0.3em] text-white/40">E / Esc para voltar à loja do mundo · aproxime-se do portal para seguir</p>
      </div>
    </Shell>
  );
}

// ---------------- Sanctuary ----------------
function SanctuaryOverlay({ game, ui }: { game: Game; ui: UISnapshot }) {
  const [tab, setTab] = useState<"altar" | "rack">((ui as unknown as { sanctuaryTab?: "altar" | "rack" }).sanctuaryTab || "altar");
  useEffect(() => {
    setTab((ui as unknown as { sanctuaryTab?: "altar" | "rack" }).sanctuaryTab || "altar");
  }, [(ui as unknown as { sanctuaryTab?: string }).sanctuaryTab]);

  return (
    <Shell wide onClose={() => game.setOverlay(null)}>
      <div className="p-5 sm:p-7">
        <h2 className="text-center font-display text-2xl font-black tracking-[0.22em] text-gold">SANTUÁRIO DA ÚLTIMA CHAMA</h2>
        <div className="mt-3 flex justify-center gap-2">
          <TabBtn active={tab === "altar"} onClick={() => setTab("altar")}>Altar da Essência</TabBtn>
          <TabBtn active={tab === "rack"} onClick={() => setTab("rack")}>Arsenal de Armas</TabBtn>
        </div>
        <div className="oly-shimmer-line my-4 h-[2px] w-full" />

        {tab === "altar" ? (
          <div>
            <div className="mb-4 flex items-center justify-center gap-2 text-lg font-black text-purple-200">
              <Icon name="relic-shard" size={22} className="text-purple-300" /> Essência Divina disponível: {ui.essence}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {PERM_UPGRADE_DEFS.map((d) => {
                const lv = ui.perm[d.key];
                const maxed = lv >= d.max;
                const cost = d.cost(lv);
                const can = ui.essence >= cost && !maxed;
                return (
                  <div key={d.key} className="flex items-center gap-3 rounded-lg border border-amber-200/20 bg-black/40 p-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-amber-200/30 bg-[#241830] text-amber-300"><Icon name={d.icon} size={26} /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-[14px] font-bold text-amber-50">{d.name}</span>
                        <span className="flex gap-0.5">{Array.from({ length: d.max }).map((_, i) => <i key={i} className={`h-2 w-2 rotate-45 rounded-[1px] ${i < lv ? "bg-amber-300" : "bg-white/15"}`} />)}</span>
                      </div>
                      <div className="text-[12px] text-white/65">{d.desc(lv)}{lv > 0 && <span className="text-emerald-300"> → {d.desc(lv + 1)}</span>}</div>
                      <button disabled={!can} onClick={() => game.sanctuaryUpgrade(d.key)} className={`oly-btn mt-1.5 rounded px-3 py-1.5 text-[12px] font-black uppercase ${maxed ? "" : can ? "oly-btn-primary" : ""}`}>
                        {maxed ? "Nível máximo" : <span className="inline-flex items-center gap-1"><Icon name="relic-shard" size={13} /> {cost} · Melhorar</span>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-center text-[12px] text-white/50">A progressão permanente é preservada entre mortes. Um guerreiro habilidoso consegue vencer sem ela.</p>
          </div>
        ) : (
          <div>
            <p className="mb-3 text-center text-[13px] text-white/65">Escolha as duas armas iniciais. Armas desbloqueadas em aventuras permanecem disponíveis aqui.</p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {Object.values(WEAPONS).map((w) => {
                const unlocked = ui.unlockedWeapons.includes(w.id);
                const slot0 = ui.loadout[0] === w.id;
                const slot1 = ui.loadout[1] === w.id;
                return (
                  <div key={w.id} className={`flex flex-col rounded-lg border p-3 ${unlocked ? "border-amber-200/30 bg-black/40" : "border-white/10 bg-black/50 opacity-70"}`}>
                    <div className="flex items-center gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded border border-white/15 bg-[#1c1530]" style={{ color: w.color }}><Icon name={w.icon} size={26} /></span>
                      <div>
                        <div className="font-display text-[13.5px] font-bold text-amber-50">{w.name}</div>
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: w.color }}>{elementLabel(w.element)} · {w.damage} dano · {w.cooldown}s</div>
                      </div>
                    </div>
                    <p className="mt-1.5 flex-1 text-[11.5px] leading-snug text-white/60">{w.trait}</p>
                    {unlocked ? (
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <button onClick={() => game.selectLoadout(0, w.id)} className={`oly-btn rounded px-2 py-1.5 text-[11px] font-bold uppercase ${slot0 ? "oly-btn-primary" : ""}`}>{slot0 ? "✓ Slot 1" : "Slot 1"}</button>
                        <button onClick={() => game.selectLoadout(1, w.id)} className={`oly-btn rounded px-2 py-1.5 text-[11px] font-bold uppercase ${slot1 ? "oly-btn-primary" : ""}`}>{slot1 ? "✓ Slot 2" : "Slot 2"}</button>
                      </div>
                    ) : (
                      <div className="mt-2 rounded border border-white/10 bg-black/40 px-2 py-1.5 text-center text-[10.5px] font-bold uppercase tracking-widest text-white/45">
                        🔒 Encontre ou compre em sua jornada
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={`oly-btn rounded-md px-5 py-2 text-sm font-bold uppercase ${active ? "oly-btn-primary" : ""}`}>{children}</button>;
}

// ---------------- Death ----------------
function DeathOverlay({ game, ui }: { game: Game; ui: UISnapshot }) {
  const d = ui.death!;
  return (
    <div className="anim-fade fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-gradient-to-b from-[#1a0308]/92 to-black/95 p-4">
      <div className="anim-slide-up w-full max-w-2xl rounded-lg border border-red-500/30 bg-black/70 p-6 text-center shadow-[0_0_80px_rgba(160,20,30,0.35)] sm:p-9">
        <div className="text-[11px] font-bold uppercase tracking-[0.5em] text-red-300/80">{d.region}</div>
        <h2 className="font-display mt-1 text-[clamp(2.4rem,8vw,4.6rem)] font-black leading-none tracking-[0.12em] text-[#ff5a5a] [text-shadow:0_0_50px_rgba(224,56,76,0.5),0_6px_20px_#000]">VOCÊ CAIU</h2>
        <div className="mt-1 font-display text-lg tracking-[0.3em] text-red-100/85">{d.nodeName}</div>
        <p className="mx-auto mt-3 max-w-md text-[14px] italic leading-relaxed text-white/65">
          "E mesmo nas profundezas, a última chama de Prometeu se recusa a apagar. O santuário reconstrói o guerreiro. A tentativa termina — a guerra, não."
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <DeathStat icon="skull-boss" label="Chefes derrotados" value={`${d.bosses.length}/4`} />
          <DeathStat icon="sword" label="Inimigos eliminados" value={d.kills} />
          <DeathStat icon="blood" label="Dano causado" value={d.damage} />
          <DeathStat icon="gear" label="Tempo" value={formatTime(d.time)} />
          <DeathStat icon="coin" label="Ouro coletado" value={d.gold} />
          <DeathStat icon="relic-shard" label="Essência Divina" value={`+${d.essence}`} accent="text-purple-300" />
        </div>
        <div className="mt-3 rounded-md border border-purple-300/25 bg-purple-950/30 p-2.5 text-[12px] text-purple-100/80">
          O ouro, armas e bênçãos desta tentativa se foram — mas a <b>Essência Divina ({ui.essence} total)</b> e as melhorias permanecem no Santuário.
        </div>
        <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
          <button className="oly-btn oly-btn-primary rounded-md px-8 py-3.5 text-lg font-black uppercase" onClick={() => game.gotoSanctuary()}>
            Retornar ao Santuário
          </button>
          <button className="oly-btn rounded-md px-6 py-3.5 text-sm font-bold uppercase" onClick={() => game.toMenu()}>Menu Principal</button>
        </div>
      </div>
    </div>
  );
}
function DeathStat({ icon, label, value, accent }: { icon: string; label: string; value: React.ReactNode; accent?: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/45 px-3 py-2.5">
      <Icon name={icon} size={20} className={`mx-auto ${accent || "text-amber-200/90"}`} />
      <div className={`mt-1 text-xl font-black ${accent || "text-white"}`}>{value}</div>
      <div className="text-[9.5px] font-bold uppercase tracking-widest text-white/45">{label}</div>
    </div>
  );
}

// ---------------- Victory ----------------
function VictoryOverlay({ game, ui }: { game: Game; ui: UISnapshot }) {
  const v = ui.victory!;
  return (
    <div className="anim-fade fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-gradient-to-b from-[#241a04]/92 via-[#0c0818]/94 to-black/97 p-4">
      <div className="anim-slide-up w-full max-w-3xl rounded-lg border border-amber-300/40 bg-black/70 p-6 text-center shadow-[0_0_100px_rgba(244,217,139,0.3)] sm:p-10">
        <div className="text-[11px] font-bold uppercase tracking-[0.5em] text-amber-200/80">A Queda dos Deuses — Concluída</div>
        <h2 className="font-display oly-title-gradient mt-1 text-[clamp(2.6rem,9vw,5.5rem)] font-black leading-none tracking-[0.1em]">OLIMPO LIVRE</h2>
        <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-amber-50/85">
          Zeus jaz entre os escombros do trono, e o fogo corrompido se dissipa da montanha. Pela primeira vez em séculos,
          a luz do amanhecer toca o mundo dos vivos sem medo dos deuses. Asterion, o mortal que carregou a última chama de
          Prometeu, é lembrado não como um servo dos deuses — mas como o homem que devolveu o destino à humanidade.
          E quando as cinzas assentam, a chama do Santuário crepita novamente: sempre que o mundo precisar, um guerreiro será reconstruído.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <DeathStat icon="skull-boss" label="Chefes" value={`${v.bosses.length}/4`} accent="text-amber-300" />
          <DeathStat icon="gear" label="Tempo total" value={formatTime(v.time)} />
          <DeathStat icon="sword" label="Inimigos" value={v.kills} />
          <DeathStat icon="relic-shard" label="Essência" value={`+${v.essence}`} accent="text-purple-300" />
        </div>
        <div className="mt-4 grid gap-2 text-left sm:grid-cols-3">
          <BuildList title="Armas" items={v.weapons.map((w) => WEAPONS[w]?.name || w)} />
          <BuildList title="Bênçãos" items={v.blessings.map(([id, r]) => `${BLESSINGS[id]?.name || id}${r > 1 ? ` ${r}` : ""}`)} />
          <BuildList title="Relíquias" items={v.relics.map((r) => RELICS[r]?.name || r)} />
        </div>
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <button className="oly-btn oly-btn-primary rounded-md px-8 py-3.5 text-lg font-black uppercase" onClick={() => game.startNewGame()}>
            ↻ Nova Tentativa
          </button>
          <button className="oly-btn rounded-md px-6 py-3.5 text-sm font-bold uppercase" onClick={() => game.toMenu()}>Menu Principal</button>
        </div>
      </div>
    </div>
  );
}
function BuildList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-md border border-amber-200/20 bg-black/40 p-2.5">
      <div className="mb-1 font-display text-[11px] font-black uppercase tracking-[0.3em] text-amber-200/90">{title}</div>
      {items.length === 0 ? <div className="text-[11.5px] text-white/40">—</div> : items.map((s, i) => <div key={i} className="truncate text-[12px] text-white/75">• {s}</div>)}
    </div>
  );
}

// ---------------- Dialog ----------------
function DialogOverlay({ game, ui }: { game: Game; ui: UISnapshot }) {
  const d = ui.dialog!;
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/55 p-4 sm:items-center" onPointerDown={(e) => { if (e.target === e.currentTarget) game.setOverlay(null); }}>
      <div className="oly-panel anim-slide-up w-full max-w-2xl rounded-lg p-6 sm:p-8">
        <div className="text-[11px] font-black uppercase tracking-[0.4em] text-amber-300/90">{d.speaker}</div>
        <h3 className="font-display mt-1 text-2xl font-black tracking-[0.12em] text-gold">{d.title}</h3>
        <div className="oly-shimmer-line my-3 h-[2px] w-full" />
        <p className="text-[15.5px] leading-relaxed text-[#ece4d2]/92">{d.body}</p>
        <div className="mt-5 flex justify-end">
          <button className="oly-btn oly-btn-primary rounded-md px-6 py-2.5 text-sm font-black uppercase" onClick={() => game.setOverlay(null)}>
            Continuar <span className="key-cap ml-2">E</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------- Transition ----------------
function TransitionOverlay({ ui }: { ui: UISnapshot }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
      <div className="flex flex-col items-center px-6 text-center">
        <div className="anim-fade text-[11px] font-black uppercase tracking-[0.5em] text-amber-200/80">{ui.transitionLabel}</div>
        <div className="font-display oly-title-gradient anim-slide-up mt-2 text-[clamp(1.6rem,5vw,3.4rem)] font-black leading-tight tracking-[0.14em]">{ui.transitionSub.split(" — ")[0]}</div>
        <div className="mt-1 text-[13px] font-semibold uppercase tracking-[0.3em] text-white/60">{ui.transitionSub.split(" — ")[1] || ""}</div>
        <div className="mt-5 h-1 w-64 overflow-hidden rounded-full bg-white/10">
          <div className="oly-shimmer-line h-full w-full" />
        </div>
      </div>
    </div>
  );
}
