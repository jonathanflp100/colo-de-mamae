/**
 * Sintetizador de sons para "Acalmar o bebê" (Web Audio API).
 * Gera batimento do útero, chuva, ruído rosa, ruído branco, "shhh" e cantiga
 * de ninar sem nenhum arquivo de áudio: funciona offline e ocupa pouca memória.
 *
 * Os sons rítmicos (coração e cantiga) são agendados aos poucos, com um
 * agendador que olha um pouco à frente, para tocarem sem parar pelo tempo
 * que a mãe escolher.
 */

export type SoundType = 'heartbeat' | 'rain' | 'pink' | 'lullaby' | 'white' | 'shhh';

const LOOKAHEAD_SECONDS = 1.5; // quanto tempo à frente os eventos são agendados
const SCHEDULER_TICK_MS = 250; // de quanto em quanto tempo o agendador roda

class SoundSynthesizer {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private intervalIds: ReturnType<typeof setInterval>[] = [];
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private fadeTimerId: ReturnType<typeof setTimeout> | null = null;
  private isRunning = false;
  private currentSoundType: SoundType | null = null;
  private volume = 0.5;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return null;
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === 'suspended') {
      // Precisa acontecer dentro do toque da mãe no botão (regra dos navegadores)
      this.audioCtx.resume().catch(() => undefined);
    }
    return this.audioCtx;
  }

  /** Ruído branco de 2 s, reaproveitado por todos os sons de ruído. */
  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer || this.noiseBuffer.sampleRate !== ctx.sampleRate) {
      const size = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  private track<T extends AudioNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  private loopNoise(ctx: AudioContext, buffer?: AudioBuffer): AudioBufferSourceNode {
    const src = this.track(ctx.createBufferSource());
    src.buffer = buffer ?? this.getNoiseBuffer(ctx);
    src.loop = true;
    return src;
  }

  public play(type: SoundType, volume: number = 0.5, durationMinutes: number = 0) {
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.volume = volume;
    this.currentSoundType = type;
    this.isRunning = true;

    this.masterGain = ctx.createGain();
    // Começa em silêncio e sobe em 1,5 s, para não assustar o bebê
    this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.masterGain.gain.linearRampToValueAtTime(this.levelFor(type, volume), ctx.currentTime + 1.5);
    this.masterGain.connect(ctx.destination);

    switch (type) {
      case 'white':
        this.startWhiteNoise(ctx);
        break;
      case 'pink':
        this.startPinkNoise(ctx);
        break;
      case 'shhh':
        this.startShhh(ctx);
        break;
      case 'heartbeat':
        this.startHeartbeat(ctx);
        break;
      case 'rain':
        this.startRain(ctx);
        break;
      case 'lullaby':
        this.startLullaby(ctx);
        break;
    }

    if (durationMinutes > 0) {
      const durationMs = durationMinutes * 60 * 1000;
      this.timerId = setTimeout(() => this.fadeOutAndStop(10), Math.max(1000, durationMs - 10000));
    }
  }

  /** Cada som tem um volume base diferente para soarem parecidos. */
  private levelFor(type: SoundType, volume: number): number {
    const base: Record<SoundType, number> = {
      heartbeat: 1.0,
      rain: 0.9,
      pink: 0.9,
      white: 0.45,
      shhh: 0.8,
      lullaby: 1.0,
    };
    return Math.max(0.0001, Math.min(1, volume) * base[type]);
  }

  private startWhiteNoise(ctx: AudioContext) {
    const src = this.loopNoise(ctx);
    const lowpass = this.track(ctx.createBiquadFilter());
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 6000;
    src.connect(lowpass).connect(this.masterGain!);
    src.start();
  }

  private startPinkNoise(ctx: AudioContext) {
    const size = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const out = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < size; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    const src = this.loopNoise(ctx, buffer);
    src.connect(this.masterGain!);
    src.start();
  }

  private startShhh(ctx: AudioContext) {
    const src = this.loopNoise(ctx);
    const band = this.track(ctx.createBiquadFilter());
    band.type = 'bandpass';
    band.frequency.value = 2500;
    band.Q.value = 0.9;

    // "Shhh... shhh..." respirando a cada ~2,5 s
    const swell = this.track(ctx.createGain());
    swell.gain.value = 0.55;
    const lfo = this.track(ctx.createOscillator());
    lfo.frequency.value = 0.4;
    const lfoDepth = this.track(ctx.createGain());
    lfoDepth.gain.value = 0.45;
    lfo.connect(lfoDepth).connect(swell.gain);

    src.connect(band).connect(swell).connect(this.masterGain!);
    lfo.start();
    src.start();
  }

  private startRain(ctx: AudioContext) {
    // Base: chuva grossa (ruído com graves)
    const bed = this.loopNoise(ctx);
    const bedFilter = this.track(ctx.createBiquadFilter());
    bedFilter.type = 'lowpass';
    bedFilter.frequency.value = 1200;
    const bedGain = this.track(ctx.createGain());
    bedGain.gain.value = 0.8;
    bed.connect(bedFilter).connect(bedGain).connect(this.masterGain!);
    bed.start();

    // Por cima: gotas finas (ruído agudo bem baixinho)
    const drops = this.loopNoise(ctx);
    const dropFilter = this.track(ctx.createBiquadFilter());
    dropFilter.type = 'highpass';
    dropFilter.frequency.value = 3000;
    const dropGain = this.track(ctx.createGain());
    dropGain.gain.value = 0.12;
    drops.connect(dropFilter).connect(dropGain).connect(this.masterGain!);
    drops.start(0, 0.7);
  }

  /**
   * Batimento do útero (~66 bpm). Cada batida tem um "tum" grave com
   * harmônicos (para dar para ouvir até em caixinha de celular) e um
   * sopro abafado, como o som de dentro da barriga.
   */
  private startHeartbeat(ctx: AudioContext) {
    // Sopro do útero, contínuo e bem baixo
    const whoosh = this.loopNoise(ctx);
    const whooshFilter = this.track(ctx.createBiquadFilter());
    whooshFilter.type = 'lowpass';
    whooshFilter.frequency.value = 400;
    const whooshGain = this.track(ctx.createGain());
    whooshGain.gain.value = 0.18;
    whoosh.connect(whooshFilter).connect(whooshGain).connect(this.masterGain!);
    whoosh.start();

    const beatInterval = 60 / 66;
    let nextBeat = ctx.currentTime + 0.1;

    const thump = (time: number, strength: number) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, time);
      osc.frequency.exponentialRampToValueAtTime(55, time + 0.12);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.exponentialRampToValueAtTime(strength, time + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

      osc.connect(filter).connect(env).connect(this.masterGain!);
      osc.start(time);
      osc.stop(time + 0.22);
      osc.onended = () => env.disconnect();
    };

    const schedule = () => {
      if (!this.isRunning || !this.masterGain) return;
      while (nextBeat < ctx.currentTime + LOOKAHEAD_SECONDS) {
        thump(nextBeat, 0.9); // tum
        thump(nextBeat + 0.28, 0.6); // tum (mais fraco)
        nextBeat += beatInterval;
      }
    };
    schedule();
    this.intervalIds.push(setInterval(schedule, SCHEDULER_TICK_MS));
  }

  /** Caixinha de música tocando "Brilha, brilha, estrelinha" bem devagar. */
  private startLullaby(ctx: AudioContext) {
    const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.0, A4 = 440.0;
    // [frequência, duração em tempos]; 0 = pausa
    const melody: [number, number][] = [
      [C4, 1], [C4, 1], [G4, 1], [G4, 1], [A4, 1], [A4, 1], [G4, 2],
      [F4, 1], [F4, 1], [E4, 1], [E4, 1], [D4, 1], [D4, 1], [C4, 2],
      [G4, 1], [G4, 1], [F4, 1], [F4, 1], [E4, 1], [E4, 1], [D4, 2],
      [G4, 1], [G4, 1], [F4, 1], [F4, 1], [E4, 1], [E4, 1], [D4, 2],
      [C4, 1], [C4, 1], [G4, 1], [G4, 1], [A4, 1], [A4, 1], [G4, 2],
      [F4, 1], [F4, 1], [E4, 1], [E4, 1], [D4, 1], [D4, 1], [C4, 2],
      [0, 3],
    ];
    const beat = 0.75; // segundos por tempo (bem lento)
    let index = 0;
    let nextTime = ctx.currentTime + 0.2;

    const bell = (freq: number, time: number) => {
      // Fundamental + um harmônico suave = timbre de caixinha de música
      [1, 2.01].forEach((mult, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq * 2 * mult; // uma oitava acima: mais delicado
        const env = ctx.createGain();
        const peak = i === 0 ? 0.35 : 0.08;
        env.gain.setValueAtTime(0.0001, time);
        env.gain.exponentialRampToValueAtTime(peak, time + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, time + 1.6);
        osc.connect(env).connect(this.masterGain!);
        osc.start(time);
        osc.stop(time + 1.7);
        osc.onended = () => env.disconnect();
      });
    };

    const schedule = () => {
      if (!this.isRunning || !this.masterGain) return;
      while (nextTime < ctx.currentTime + LOOKAHEAD_SECONDS) {
        const [freq, len] = melody[index % melody.length];
        if (freq > 0) bell(freq, nextTime);
        nextTime += len * beat;
        index++;
      }
    };
    schedule();
    this.intervalIds.push(setInterval(schedule, SCHEDULER_TICK_MS));
  }

  public setVolume(vol: number) {
    this.volume = vol;
    if (this.masterGain && this.audioCtx && this.currentSoundType) {
      const now = this.audioCtx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.levelFor(this.currentSoundType, vol), now + 0.1);
    }
  }

  public fadeOutAndStop(fadeSeconds: number = 5) {
    if (this.masterGain && this.audioCtx) {
      const now = this.audioCtx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
      this.fadeTimerId = setTimeout(() => this.stop(), fadeSeconds * 1000);
    } else {
      this.stop();
    }
  }

  public stop() {
    if (this.timerId) clearTimeout(this.timerId);
    if (this.fadeTimerId) clearTimeout(this.fadeTimerId);
    this.timerId = null;
    this.fadeTimerId = null;
    this.intervalIds.forEach((id) => clearInterval(id));
    this.intervalIds = [];

    this.nodes.forEach((node) => {
      try {
        (node as any).stop?.();
      } catch {
        // já estava parado
      }
      try {
        node.disconnect();
      } catch {
        // já estava desconectado
      }
    });
    this.nodes = [];

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // já estava desconectado
      }
      this.masterGain = null;
    }
    this.isRunning = false;
    this.currentSoundType = null;
  }

  public getStatus() {
    return {
      isPlaying: this.isRunning,
      soundType: this.currentSoundType,
    };
  }
}

export const soundSynthesizer = new SoundSynthesizer();
