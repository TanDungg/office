// Lightweight Web Audio API synthesizer — zero external audio assets required

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainValue = 0.06,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore Web Audio errors on restricted devices
  }
}

export function playTick(enabled: boolean): void {
  if (!enabled) return;
  playTone(620, 0.045, 'triangle', 0.035);
}

export function playCommit(enabled: boolean, side: 'left' | 'right'): void {
  if (!enabled) return;
  playTone(side === 'right' ? 540 : 440, 0.07, 'sine', 0.06);
  playTone(side === 'right' ? 720 : 520, 0.09, 'sine', 0.045, 0.045);
}

export function playPowerUp(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0.08, 'triangle', 0.055);
  playTone(880, 0.14, 'triangle', 0.055, 0.065);
}

export function playPromotion(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.1, 'triangle', 0.06, 0);
  playTone(659.25, 0.1, 'triangle', 0.06, 0.09);
  playTone(783.99, 0.18, 'triangle', 0.065, 0.18);
}

export function playGameOver(enabled: boolean): void {
  if (!enabled) return;
  playTone(330, 0.14, 'sawtooth', 0.04, 0);
  playTone(261.63, 0.16, 'sawtooth', 0.04, 0.12);
  playTone(196, 0.28, 'sawtooth', 0.045, 0.25);
}

export function playNotification(enabled: boolean): void {
  if (!enabled) return;
  playTone(784, 0.06, 'sine', 0.045, 0);
  playTone(1046.5, 0.09, 'sine', 0.045, 0.06);
}

export function playError(enabled: boolean): void {
  if (!enabled) return;
  playTone(240, 0.11, 'sawtooth', 0.04, 0);
  playTone(185, 0.14, 'sawtooth', 0.04, 0.09);
}

export function playFootstep(enabled: boolean): void {
  if (!enabled) return;
  playTone(125, 0.05, 'triangle', 0.035);
}
