// ============================================================
// OLYMPUS — Áudio procedural (WebAudio): SFX + música ambiente
// ============================================================

type MusicMode = "menu" | "sanctuary" | "explore" | "combat" | "boss" | "shop" | "victory" | "death" | "off";

export class AudioMan {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  musicVol = 0.55;
  sfxVol = 0.8;
  private mode: MusicMode = "off";
  private step = 0;
  private nextNoteT = 0;
  private timer: number | null = null;
  private started = false;
  private noiseBuf: AudioBuffer | null = null;

  ensure(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol * 0.5;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.master);
      // noise buffer
      const len = this.ctx.sampleRate * 1;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.started = true;
      this.startScheduler();
    } catch (e) {
      console.warn("Audio indisponível", e);
    }
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVol = music;
    this.sfxVol = sfx;
    if (this.musicGain && this.ctx) this.musicGain.gain.setTargetAtTime(music * 0.5, this.ctx.currentTime, 0.1);
    if (this.sfxGain && this.ctx) this.sfxGain.gain.setTargetAtTime(sfx, this.ctx.currentTime, 0.05);
  }

  setMode(mode: MusicMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
  }

  getMode(): MusicMode {
    return this.mode;
  }

  // ---------------- SFX ----------------
  private tone(freq: number, dur: number, type: OscillatorType, vol: number, opts: { slide?: number; delay?: number; attack?: number; dest?: GainNode | null } = {}): void {
    if (!this.ctx || !this.sfxGain) return;
    const t0 = this.ctx.currentTime + (opts.delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (opts.slide !== undefined) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slide), t0 + dur);
    const atk = opts.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(opts.dest || this.sfxGain);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  private noise(dur: number, vol: number, filterFreq: number, opts: { type?: BiquadFilterType; slide?: number; delay?: number } = {}): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + (opts.delay || 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = opts.type || "bandpass";
    f.frequency.setValueAtTime(filterFreq, t0);
    if (opts.slide !== undefined) f.frequency.exponentialRampToValueAtTime(Math.max(40, opts.slide), t0 + dur);
    f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  sfx(name: string): void {
    if (!this.started) return;
    this.ensure();
    if (!this.ctx) return;
    switch (name) {
      case "slash":
        this.noise(0.14, 0.25, 2600, { slide: 700, type: "bandpass" });
        this.tone(320, 0.1, "triangle", 0.1, { slide: 140 });
        break;
      case "slash_heavy":
        this.noise(0.22, 0.35, 1400, { slide: 300 });
        this.tone(160, 0.22, "sawtooth", 0.16, { slide: 60 });
        break;
      case "bow":
        this.noise(0.12, 0.22, 3200, { slide: 900, type: "highpass" });
        this.tone(520, 0.08, "triangle", 0.08, { slide: 260 });
        break;
      case "magic":
        this.tone(680, 0.18, "sine", 0.16, { slide: 240 });
        this.tone(1020, 0.22, "sine", 0.08, { slide: 360, delay: 0.02 });
        break;
      case "hit":
        this.noise(0.09, 0.3, 900, { slide: 300, type: "lowpass" });
        this.tone(140, 0.09, "square", 0.12, { slide: 70 });
        break;
      case "crit":
        this.noise(0.16, 0.4, 1800, { slide: 500, type: "lowpass" });
        this.tone(220, 0.16, "sawtooth", 0.2, { slide: 90 });
        this.tone(880, 0.12, "triangle", 0.12, { slide: 1320, delay: 0.01 });
        break;
      case "hurt":
        this.tone(200, 0.2, "sawtooth", 0.22, { slide: 70 });
        this.noise(0.16, 0.25, 700, { type: "lowpass" });
        break;
      case "dodge":
        this.noise(0.18, 0.18, 1200, { slide: 3200, type: "bandpass" });
        break;
      case "coin":
        this.tone(988, 0.07, "square", 0.08);
        this.tone(1319, 0.16, "square", 0.08, { delay: 0.06 });
        break;
      case "potion":
        this.tone(420, 0.12, "sine", 0.14, { slide: 640 });
        this.tone(640, 0.2, "sine", 0.12, { slide: 880, delay: 0.1 });
        break;
      case "chest":
        this.noise(0.12, 0.2, 500, { type: "lowpass" });
        this.tone(523, 0.1, "triangle", 0.12, { delay: 0.12 });
        this.tone(784, 0.22, "triangle", 0.12, { delay: 0.2 });
        break;
      case "buy":
        this.tone(659, 0.09, "triangle", 0.12);
        this.tone(988, 0.2, "triangle", 0.12, { delay: 0.08 });
        this.noise(0.2, 0.1, 4000, { type: "highpass", delay: 0.05 });
        break;
      case "denied":
        this.tone(220, 0.14, "square", 0.12, { slide: 160 });
        this.tone(160, 0.2, "square", 0.1, { delay: 0.1, slide: 110 });
        break;
      case "reward":
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.12, { delay: i * 0.09 }));
        break;
      case "blessing":
        [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, "sine", 0.1, { delay: i * 0.12 }));
        break;
      case "lightning":
        this.noise(0.5, 0.5, 2400, { slide: 200, type: "lowpass" });
        this.tone(90, 0.4, "sawtooth", 0.25, { slide: 40 });
        this.noise(0.12, 0.4, 5200, { type: "highpass" });
        break;
      case "fire":
        this.noise(0.4, 0.28, 700, { slide: 200, type: "lowpass" });
        break;
      case "ice":
        this.tone(1200, 0.25, "sine", 0.12, { slide: 2400 });
        this.noise(0.25, 0.16, 5000, { type: "highpass", slide: 7000 });
        break;
      case "poison":
        this.tone(300, 0.3, "sine", 0.12, { slide: 140 });
        this.noise(0.3, 0.12, 900, { type: "bandpass", slide: 300 });
        break;
      case "wave":
        this.noise(0.5, 0.3, 500, { slide: 1400, type: "bandpass" });
        break;
      case "slam":
        this.noise(0.3, 0.5, 300, { slide: 80, type: "lowpass" });
        this.tone(70, 0.3, "sine", 0.35, { slide: 35 });
        break;
      case "boss_roar":
        this.tone(80, 0.7, "sawtooth", 0.3, { slide: 45 });
        this.tone(120, 0.6, "square", 0.16, { slide: 60, delay: 0.05 });
        this.noise(0.7, 0.3, 500, { slide: 150, type: "lowpass" });
        break;
      case "phase":
        this.tone(196, 0.5, "sawtooth", 0.18, { slide: 392 });
        this.tone(392, 0.7, "triangle", 0.14, { delay: 0.15, slide: 784 });
        this.noise(0.6, 0.25, 1000, { slide: 3000 });
        break;
      case "door":
        this.noise(0.35, 0.2, 300, { slide: 900, type: "bandpass" });
        this.tone(110, 0.3, "square", 0.1, { slide: 80 });
        break;
      case "portal":
        [330, 415, 494, 659].forEach((f, i) => this.tone(f, 0.5, "sine", 0.1, { delay: i * 0.08 }));
        break;
      case "death":
        [440, 349, 262, 175].forEach((f, i) => this.tone(f, 0.5, "triangle", 0.16, { delay: i * 0.22 }));
        break;
      case "victory":
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, "triangle", 0.14, { delay: i * 0.16 }));
        break;
      case "ui_hover":
        this.tone(700, 0.05, "sine", 0.05);
        break;
      case "ui_click":
        this.tone(500, 0.07, "triangle", 0.1, { slide: 760 });
        break;
      case "step":
        this.noise(0.05, 0.05, 500 + Math.random() * 300, { type: "lowpass" });
        break;
      case "petrify":
        this.tone(1800, 0.4, "sine", 0.14, { slide: 300 });
        this.noise(0.4, 0.2, 3000, { type: "highpass", slide: 600 });
        break;
      case "revive":
        [262, 392, 523, 784].forEach((f, i) => this.tone(f, 0.6, "sine", 0.14, { delay: i * 0.12 }));
        break;
      default:
        break;
    }
  }

  // ---------------- Música procedural ----------------
  private startScheduler(): void {
    if (this.timer !== null) return;
    this.nextNoteT = this.ctx ? this.ctx.currentTime + 0.1 : 0;
    this.timer = window.setInterval(() => this.schedule(), 90);
  }

  private schedule(): void {
    if (!this.ctx || !this.musicGain) return;
    const ahead = 0.28;
    while (this.nextNoteT < this.ctx.currentTime + ahead) {
      this.scheduleStep(this.step, this.nextNoteT);
      const bpm = this.mode === "boss" ? 132 : this.mode === "combat" ? 118 : this.mode === "menu" ? 72 : 84;
      this.nextNoteT += 60 / bpm / 2; // oitavos
      this.step = (this.step + 1) % 32;
    }
  }

  private mnote(freq: number, t: number, dur: number, type: OscillatorType, vol: number): void {
    if (!this.ctx || !this.musicGain || !isFinite(freq) || !isFinite(t)) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private mdrum(t: number, kind: "kick" | "hat" | "snare"): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuf) return;
    if (kind === "kick") {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g);
      g.connect(this.musicGain);
      o.start(t);
      o.stop(t + 0.2);
    } else {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = kind === "hat" ? 7000 : 1800;
      const g = this.ctx.createGain();
      const dur = kind === "hat" ? 0.04 : 0.12;
      g.gain.setValueAtTime(kind === "hat" ? 0.12 : 0.22, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.musicGain);
      src.start(t);
      src.stop(t + dur + 0.02);
    }
  }

  private scheduleStep(s: number, t: number): void {
    const m = this.mode;
    if (m === "off" || m === "death") {
      if (m === "death" && s === 0) this.mnote(110, t, 2.4, "triangle", 0.16);
      return;
    }
    // Escalas sombrias (D fá# etc) — frequências
    const A = [146.83, 155.56, 164.81, 174.61, 196.0, 207.65, 220.0, 233.08];
    const root = A[0]; // D3
    const minor = [0, 2, 3, 5, 7, 8, 10];
    const note = (deg: number, oct = 0) => root * Math.pow(2, (minor[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + oct)) / 12);

    // drone contínuo no início de ciclo
    if (s === 0 && (m === "menu" || m === "sanctuary" || m === "explore" || m === "shop" || m === "victory")) {
      this.mnote(root / 2, t, 3.8, "sine", 0.1);
      this.mnote(root * 1.5, t, 3.8, "sine", 0.05);
    }

    if (m === "menu") {
      const mel = [0, -1, 2, 1, 0, -1, -3, -1, 0, 2, 3, 2, 1, 0, -1, -3];
      if (s % 2 === 0) this.mnote(note(mel[(s / 2) | 0], 1), t, 0.9, "triangle", 0.07);
      if (s % 8 === 0) this.mnote(note(-3, 0), t, 2.2, "sawtooth", 0.035);
      return;
    }
    if (m === "sanctuary" || m === "shop") {
      const mel = [0, 2, 3, 2, 1, 2, 0, -1, 0, 2, 4, 3, 2, 1, 2, 0];
      if (s % 2 === 0) this.mnote(note(mel[(s / 2) | 0], 1), t, 0.7, "sine", 0.075);
      if (s % 4 === 0) this.mnote(note(-4, 0), t, 1.4, "triangle", 0.06);
      if (s % 8 === 4) this.mnote(note(3, 1), t, 1.2, "sine", 0.045);
      return;
    }
    if (m === "explore" || m === "victory") {
      const bass = [0, 0, -1, -1, -3, -3, -4, -4];
      if (s % 4 === 0) this.mnote(note(bass[(s / 4) | 0], 0), t, 0.5, "sawtooth", 0.05);
      const mel = [0, -1, 2, -1, 3, 2, 1, -1, 0, -1, 2, 4, 3, 2, 1, 0];
      if (s % 2 === 0) this.mnote(note(mel[(s / 2) | 0], 1), t, 0.42, "triangle", 0.06);
      if (s % 2 === 0) this.mdrum(t, "hat");
      if (s % 8 === 0 || s % 8 === 4) this.mdrum(t, "kick");
      return;
    }
    if (m === "combat" || m === "boss") {
      const intense = m === "boss";
      const bassPat = [0, 0, 0, -1, 0, 0, -3, -1];
      if (s % 2 === 0) this.mnote(note(bassPat[((s / 2) | 0) % bassPat.length], 0), t, 0.22, "sawtooth", 0.075);
      if (s % 2 === 1) this.mdrum(t, "hat");
      if (s % 4 === 0) this.mdrum(t, "kick");
      if (s % 8 === 4) this.mdrum(t, "snare");
      const mel = intense
        ? [0, 2, 3, 5, 3, 2, 0, -1, 0, 2, 5, 7, 5, 3, 2, 0]
        : [0, -1, 2, 1, 0, 2, 3, 2];
      const idx = intense ? s % 16 : ((s / 2) | 0) % mel.length;
      if (s % 2 === 0) this.mnote(note(mel[idx], 1), t, 0.2, "square", 0.035);
      if (intense && s % 4 === 2) this.mnote(note(7, 1), t, 0.18, "sawtooth", 0.04);
    }
  }

  dispose(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
    this.started = false;
  }
}
