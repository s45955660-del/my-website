export type SoundKind = 'feed' | 'unlock' | 'upgrade';

const STORAGE_KEY = 'pet-net-sound-off';

export function isSoundEnabled(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== '1';
}

export function setSoundEnabled(enabled: boolean) {
  localStorage.setItem(STORAGE_KEY, enabled ? '0' : '1');
}

function playTone(frequency: number, duration: number, volume = 0.08) {
  if (typeof window === 'undefined' || !isSoundEnabled()) return;

  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
    osc.onended = () => void ctx.close();
  } catch {
    /* ignore autoplay restrictions */
  }
}

export function playSound(kind: SoundKind) {
  if (kind === 'feed') {
    playTone(523, 0.12);
    setTimeout(() => playTone(659, 0.1), 80);
    return;
  }
  if (kind === 'unlock') {
    playTone(587, 0.1);
    setTimeout(() => playTone(784, 0.12), 90);
    setTimeout(() => playTone(988, 0.14), 180);
    return;
  }
  playTone(440, 0.1);
  setTimeout(() => playTone(554, 0.1), 70);
  setTimeout(() => playTone(659, 0.15), 140);
}
