export type BoardSoundEvent = 'pin' | 'add' | 'toggle-complete' | 'toggle-reopen';

export interface SoundSynthesisSpec {
  thudStartHz: number;
  thudEndHz: number;
  thudDurationSec: number;
  thudGain: number;
  clickFreqHz: number;
  clickDurationSec: number;
  clickGain: number;
  rustleFilterHz: number;
  rustleDurationSec: number;
  rustleGain: number;
}

export const SOUND_PRESETS: Record<BoardSoundEvent, SoundSynthesisSpec> = {
  add: {
    thudStartHz: 155,
    thudEndHz: 62,
    thudDurationSec: 0.042,
    thudGain: 0.1,
    clickFreqHz: 2550,
    clickDurationSec: 0.016,
    clickGain: 0.06,
    rustleFilterHz: 1900,
    rustleDurationSec: 0.12,
    rustleGain: 0.05,
  },
  pin: {
    thudStartHz: 135,
    thudEndHz: 75,
    thudDurationSec: 0.032,
    thudGain: 0.075,
    clickFreqHz: 2850,
    clickDurationSec: 0.014,
    clickGain: 0.07,
    rustleFilterHz: 2150,
    rustleDurationSec: 0.085,
    rustleGain: 0.036,
  },
  'toggle-complete': {
    thudStartHz: 170,
    thudEndHz: 112,
    thudDurationSec: 0.026,
    thudGain: 0.045,
    clickFreqHz: 3100,
    clickDurationSec: 0.013,
    clickGain: 0.05,
    rustleFilterHz: 2350,
    rustleDurationSec: 0.125,
    rustleGain: 0.055,
  },
  'toggle-reopen': {
    thudStartHz: 125,
    thudEndHz: 85,
    thudDurationSec: 0.024,
    thudGain: 0.04,
    clickFreqHz: 2100,
    clickDurationSec: 0.013,
    clickGain: 0.045,
    rustleFilterHz: 1650,
    rustleDurationSec: 0.11,
    rustleGain: 0.048,
  },
};

export interface AudioParamLike {
  setValueAtTime: (value: number, startTime: number) => void;
  exponentialRampToValueAtTime: (value: number, endTime: number) => void;
  linearRampToValueAtTime?: (value: number, endTime: number) => void;
}

export interface AudioNodeLike {
  connect: (destination: AudioNodeLike) => AudioNodeLike | void;
}

export interface GainNodeLike extends AudioNodeLike {
  gain: AudioParamLike;
}

export interface OscillatorNodeLike extends AudioNodeLike {
  type: OscillatorType;
  frequency: AudioParamLike;
  start: (when?: number) => void;
  stop: (when?: number) => void;
}

export interface BiquadFilterNodeLike extends AudioNodeLike {
  type: BiquadFilterType;
  frequency: AudioParamLike;
  Q: { value: number };
}

export interface AudioBufferLike {
  getChannelData: (channel: number) => Float32Array;
}

export interface AudioBufferSourceNodeLike extends AudioNodeLike {
  buffer: AudioBufferLike | null;
  start: (when?: number) => void;
  stop: (when?: number) => void;
}

export interface AudioContextLike {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state: string;
  readonly destination: AudioNodeLike;
  resume?: () => Promise<void>;
  createGain: () => GainNodeLike;
  createOscillator: () => OscillatorNodeLike;
  createBiquadFilter: () => BiquadFilterNodeLike;
  createBuffer: (
    numOfChannels: number,
    length: number,
    sampleRate: number,
  ) => AudioBufferLike;
  createBufferSource: () => AudioBufferSourceNodeLike;
}

export function resolveToggleSoundEvent(nextCompleted: boolean): BoardSoundEvent {
  return nextCompleted ? 'toggle-complete' : 'toggle-reopen';
}

function getDefaultAudioContextCtor(): (new () => AudioContextLike) | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: new () => AudioContextLike;
    webkitAudioContext?: new () => AudioContextLike;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function fillShapedNoiseBuffer(
  buffer: AudioBufferLike,
  length: number,
  seedOffset: number,
): void {
  const data = buffer.getChannelData(0);
  // Deterministic soft-textured noise with slight sample-to-sample smoothing for natural paper grain
  let prev = 0;
  for (let i = 0; i < length; i++) {
    const raw =
      Math.sin((i + 1 + seedOffset) * 12.9898) * 43758.5453 -
      Math.floor(Math.sin((i + 1 + seedOffset) * 12.9898) * 43758.5453);
    const white = raw * 2 - 1;
    const smoothed = prev * 0.35 + white * 0.65;
    prev = smoothed;
    data[i] = smoothed;
  }
}

export function synthesizeBoardSound(
  ctx: AudioContextLike,
  event: BoardSoundEvent,
  noiseSeed: number = 1,
): void {
  const spec = SOUND_PRESETS[event];
  const now = ctx.currentTime;

  // 1. Subtle cork/blackboard tack thud
  const thudOsc = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thudOsc.type = 'triangle';
  thudOsc.frequency.setValueAtTime(spec.thudStartHz, now);
  thudOsc.frequency.exponentialRampToValueAtTime(
    Math.max(20, spec.thudEndHz),
    now + spec.thudDurationSec,
  );
  thudGain.gain.setValueAtTime(0.0001, now);
  thudGain.gain.exponentialRampToValueAtTime(spec.thudGain, now + 0.004);
  thudGain.gain.exponentialRampToValueAtTime(0.0001, now + spec.thudDurationSec);
  thudOsc.connect(thudGain);
  thudGain.connect(ctx.destination);
  thudOsc.start(now);
  thudOsc.stop(now + spec.thudDurationSec + 0.005);

  // 2. Crisp push-pin click transient
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = 'sine';
  clickOsc.frequency.setValueAtTime(spec.clickFreqHz, now);
  clickOsc.frequency.exponentialRampToValueAtTime(
    Math.max(200, spec.clickFreqHz * 0.62),
    now + spec.clickDurationSec,
  );
  clickGain.gain.setValueAtTime(0.0001, now);
  clickGain.gain.exponentialRampToValueAtTime(spec.clickGain, now + 0.002);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + spec.clickDurationSec);
  clickOsc.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickOsc.start(now);
  clickOsc.stop(now + spec.clickDurationSec + 0.004);

  // 3. Textured paper rustle (double-swell filtered noise envelope)
  const rustleSamples = Math.max(
    64,
    Math.floor(ctx.sampleRate * spec.rustleDurationSec),
  );
  const rustleBuffer = ctx.createBuffer(1, rustleSamples, ctx.sampleRate);
  fillShapedNoiseBuffer(rustleBuffer, rustleSamples, noiseSeed);

  const rustleSource = ctx.createBufferSource();
  rustleSource.buffer = rustleBuffer;

  const rustleFilter = ctx.createBiquadFilter();
  rustleFilter.type = 'bandpass';
  rustleFilter.Q.value = 1.65;
  rustleFilter.frequency.setValueAtTime(spec.rustleFilterHz * 0.85, now);
  rustleFilter.frequency.exponentialRampToValueAtTime(
    spec.rustleFilterHz * 1.25,
    now + spec.rustleDurationSec,
  );

  const rustleGain = ctx.createGain();
  const firstPeakAt = now + spec.rustleDurationSec * 0.18;
  const valleyAt = now + spec.rustleDurationSec * 0.42;
  const secondPeakAt = now + spec.rustleDurationSec * 0.62;
  const endAt = now + spec.rustleDurationSec;

  rustleGain.gain.setValueAtTime(0.0001, now);
  rustleGain.gain.exponentialRampToValueAtTime(spec.rustleGain, firstPeakAt);
  rustleGain.gain.exponentialRampToValueAtTime(spec.rustleGain * 0.45, valleyAt);
  rustleGain.gain.exponentialRampToValueAtTime(spec.rustleGain * 0.85, secondPeakAt);
  rustleGain.gain.exponentialRampToValueAtTime(0.0001, endAt);

  rustleSource.connect(rustleFilter);
  rustleFilter.connect(rustleGain);
  rustleGain.connect(ctx.destination);
  rustleSource.start(now);
  rustleSource.stop(endAt + 0.005);
}

export interface BoardSoundEngine {
  play: (event: BoardSoundEvent, enabled?: boolean) => boolean;
  reset: () => void;
}

export function createBoardSoundEngine(options?: {
  createContext?: () => AudioContextLike | null;
  nowMs?: () => number;
  minIntervalMs?: number;
}): BoardSoundEngine {
  let cachedCtx: AudioContextLike | null = null;
  let lastPlayedAtMs = -Infinity;
  let playCount = 0;

  const minIntervalMs = options?.minIntervalMs ?? 45;
  const nowMs = options?.nowMs ?? (() => Date.now());
  const createContext =
    options?.createContext ??
    (() => {
      const Ctor = getDefaultAudioContextCtor();
      if (!Ctor) return null;
      return new Ctor();
    });

  const play = (event: BoardSoundEvent, enabled: boolean = true): boolean => {
    if (!enabled) {
      return false;
    }

    const currentMs = nowMs();
    if (currentMs - lastPlayedAtMs < minIntervalMs) {
      return false;
    }

    try {
      if (!cachedCtx || cachedCtx.state === 'closed') {
        cachedCtx = createContext();
      }
      if (!cachedCtx) {
        return false;
      }
      if (cachedCtx.state === 'suspended' && cachedCtx.resume) {
        void cachedCtx.resume().catch(() => {});
      }

      playCount += 1;
      lastPlayedAtMs = currentMs;
      synthesizeBoardSound(cachedCtx, event, playCount * 17);
      return true;
    } catch {
      return false;
    }
  };

  const reset = () => {
    cachedCtx = null;
    lastPlayedAtMs = -Infinity;
    playCount = 0;
  };

  return { play, reset };
}

const defaultSoundEngine = createBoardSoundEngine();

export function playBoardSoundEffect(
  event: BoardSoundEvent,
  enabled: boolean = true,
): boolean {
  return defaultSoundEngine.play(event, enabled);
}
