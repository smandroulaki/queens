/**
 * Lightweight Web Audio synthesizer for tactile board feedback.
 * Zero external audio assets — works 100% offline.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore autoplay blocks
  }
}

export function playTapX(enabled: boolean): void {
  if (!enabled) return;
  playTone(520, 0.045, 0.035, 'triangle');
}

export function playPlaceQueen(enabled: boolean): void {
  if (!enabled) return;
  playTone(660, 0.09, 0.06, 'sine');
  playTone(990, 0.11, 0.03, 'sine', 0.025);
}

export function playErase(enabled: boolean): void {
  if (!enabled) return;
  playTone(340, 0.045, 0.03, 'sine');
}

export function playWinChime(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.22, 0.07, 'sine', 0);
  playTone(659.25, 0.22, 0.07, 'sine', 0.09);
  playTone(783.99, 0.28, 0.075, 'sine', 0.18);
  playTone(1046.5, 0.42, 0.08, 'sine', 0.28);
}
