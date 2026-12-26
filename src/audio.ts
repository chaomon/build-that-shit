import type { CityConfig } from './types';

export class TownAudio {
  private ctx: AudioContext | null = null;
  private masterOut: AudioNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private cityScale: number[] = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33];
  private cityId = 'kyoto';
  public enabled = true;

  public setCity(city: CityConfig): void {
    this.cityScale = city.musicScale;
    this.cityId = city.id;
  }

  public unlock(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
        comp.knee.setValueAtTime(18, this.ctx.currentTime);
        comp.ratio.setValueAtTime(4, this.ctx.currentTime);
        comp.attack.setValueAtTime(0.005, this.ctx.currentTime);
        comp.release.setValueAtTime(0.14, this.ctx.currentTime);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.85, this.ctx.currentTime);
        comp.connect(gain);
        gain.connect(this.ctx.destination);
        this.masterOut = comp;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    if (val) this.unlock();
  }

  private out(): AudioNode {
    return this.masterOut ?? this.ctx!.destination;
  }

  private getNoise(ac: AudioContext): AudioBuffer {
    if (!this.noiseBuf) {
      const len = Math.floor(ac.sampleRate * 0.35);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    return this.noiseBuf;
  }

  private scaleNote(index: number): number {
    const len = this.cityScale.length;
    const octave = Math.floor(index / len);
    const wrapped = ((index % len) + len) % len;
    return this.cityScale[wrapped] * Math.pow(2, octave);
  }

  private cityTone(
    ac: AudioContext,
    t: number,
    hz: number,
    dur: number,
    vol: number,
    brightness = 1
  ): void {
    const osc = ac.createOscillator();
    const g = ac.createGain();

    if (this.cityId === 'kyoto') {
      // Plucked koto-like triangle + gentle decay
      osc.type = 'triangle';
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(2200 * brightness, t);
      f.frequency.exponentialRampToValueAtTime(600, t + dur);
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(f);
      f.connect(g);
    } else if (this.cityId === 'tokyo') {
      // Crisp neon FM-flavored chime
      osc.type = 'sine';
      const mod = ac.createOscillator();
      const mg = ac.createGain();
      mod.type = 'triangle';
      mod.frequency.setValueAtTime(hz * 2, t);
      mg.gain.setValueAtTime(hz * 0.45 * brightness, t);
      mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.65);
      mod.connect(mg);
      mg.connect(osc.frequency);
      mod.start(t);
      mod.stop(t + dur + 0.03);
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * 0.9, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
    } else if (this.cityId === 'hongkong') {
      // Bright woody marimba pulse
      osc.type = 'sine';
      const over = ac.createOscillator();
      const og = ac.createGain();
      over.type = 'triangle';
      over.frequency.setValueAtTime(hz * 4, t);
      og.gain.setValueAtTime(vol * 0.22 * brightness, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      over.connect(og);
      og.connect(this.out());
      over.start(t);
      over.stop(t + 0.08);
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.85);
      osc.connect(g);
    } else {
      // NYC warm electric piano / Rhodes-ish tone
      osc.type = 'triangle';
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1500 * brightness, t);
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.1);
      osc.connect(f);
      f.connect(g);
    }

    g.connect(this.out());
    osc.start(t);
    osc.stop(t + dur * 1.15 + 0.03);
  }

  public playHover(): void {
    const ac = this.ctx;
    if (!this.enabled || !ac || ac.state !== 'running') return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.cityId === 'tokyo' ? 880 : 620, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.025);
    g.gain.setValueAtTime(0.03, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(g);
    g.connect(this.out());
    osc.start(t);
    osc.stop(t + 0.035);
  }

  public playPlace(tierIndex = 0): void {
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime;

    // Soft tactile thump
    const sub = ac.createOscillator();
    const sg = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, t);
    sub.frequency.exponentialRampToValueAtTime(68, t + 0.09);
    sg.gain.setValueAtTime(0.18, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    sub.connect(sg);
    sg.connect(this.out());
    sub.start(t);
    sub.stop(t + 0.12);

    this.cityTone(ac, t, this.scaleNote(Math.min(tierIndex, 5)), 0.18, 0.14, 0.9);
  }

  public playMerge(tierIndex: number, chainDepth: number, isSuper: boolean): void {
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime;
    const rootIdx = Math.min(tierIndex + chainDepth - 1, 9);
    const notes = isSuper
      ? [rootIdx, rootIdx + 2, rootIdx + 3, rootIdx + 5]
      : [rootIdx, rootIdx + 2, rootIdx + 4];
    notes.forEach((n, i) => {
      this.cityTone(ac, t + i * 0.055, this.scaleNote(n), 0.32, isSuper ? 0.18 : 0.15, isSuper ? 1.35 : 1.05);
    });
    if (isSuper) {
      // Extra octave sparkle
      this.cityTone(ac, t + 0.22, this.scaleNote(rootIdx + 6), 0.45, 0.12, 1.5);
    }
  }

  public playRoamerMove(): void {
    const ac = this.ctx;
    if (!this.enabled || !ac || ac.state !== 'running') return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(135, t + 0.07);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    osc.connect(g);
    g.connect(this.out());
    osc.start(t);
    osc.stop(t + 0.09);
  }

  public playJumperWarp(): void {
    const ac = this.ctx;
    if (!this.enabled || !ac || ac.state !== 'running') return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g);
    g.connect(this.out());
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playTrap(count: number): void {
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime;
    // Resonant low gong/bell + ascending triumph chord
    this.cityTone(ac, t, this.scaleNote(0) * 0.5, 0.55, 0.24, 0.8);
    for (let i = 0; i < Math.min(count + 2, 5); i++) {
      this.cityTone(ac, t + 0.05 + i * 0.06, this.scaleNote(i + 2), 0.36, 0.14, 1.3);
    }
  }

  public playCrane(): void {
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime;
    // Crisp mechanical zap
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1400, t);
    f.frequency.exponentialRampToValueAtTime(280, t + 0.18);
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.18);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(f);
    f.connect(g);
    g.connect(this.out());
    osc.start(t);
    osc.stop(t + 0.22);

    const src = ac.createBufferSource();
    src.buffer = this.getNoise(ac);
    const ng = ac.createGain();
    ng.gain.setValueAtTime(0.08, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    src.connect(ng);
    ng.connect(this.out());
    src.start(t);
    src.stop(t + 0.12);
  }

  public playGrant(isBig: boolean): void {
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime;
    const count = isBig ? 7 : 5;
    for (let i = 0; i < count; i++) {
      this.cityTone(ac, t + i * 0.055, this.scaleNote(i + 1), 0.42, 0.16, 1.45);
    }
  }

  public playHold(): void {
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime;
    this.cityTone(ac, t, this.scaleNote(2), 0.12, 0.12, 1.0);
    this.cityTone(ac, t + 0.045, this.scaleNote(4), 0.15, 0.11, 1.1);
  }

  public playInvalid(): void {
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.1);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.out());
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playGameOver(): void {
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime;
    [4, 3, 2, 0].forEach((n, i) => {
      this.cityTone(ac, t + i * 0.14, this.scaleNote(n), 0.55, 0.16, 0.85);
    });
  }
}
