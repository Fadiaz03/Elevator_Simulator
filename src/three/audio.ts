// Simple Web Audio sounds untuk simulator elevator.
// AudioContext perlu di-resume oleh user gesture (browser policy).
// Kita auto-resume on first interaction via attachAudioUnlock().

let ctx: AudioContext | null = null;
let unlocked = false;

const getCtx = (): AudioContext => {
  if (!ctx) {
    const AC = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    ctx = new AC();
  }
  return ctx;
};

export const attachAudioUnlock = () => {
  if (unlocked) return;
  const unlock = () => {
    const c = getCtx();
    if (c.state === "suspended") c.resume().catch(() => {});
    unlocked = true;
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
};

const playBell = (
  c: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume = 0.35,
) => {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  // Slight detune for richer tone
  const osc2 = c.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.value = freq * 2.005;
  const gain2 = c.createGain();
  osc.connect(gain);
  osc2.connect(gain2);
  gain.connect(c.destination);
  gain2.connect(c.destination);

  const t0 = c.currentTime + startOffset;
  // Fast attack
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  // Slow exponential decay
  gain.gain.exponentialRampToValueAtTime(0.0005, t0 + duration);
  gain2.gain.setValueAtTime(0, t0);
  gain2.gain.linearRampToValueAtTime(volume * 0.25, t0 + 0.015);
  gain2.gain.exponentialRampToValueAtTime(0.0005, t0 + duration * 0.7);

  osc.start(t0);
  osc.stop(t0 + duration);
  osc2.start(t0);
  osc2.stop(t0 + duration * 0.75);
};

// "Ding-dong" hotel elevator chime: tinggi dulu, lalu rendah.
// Tipikal: B5 (988 Hz) → E5 (659 Hz)
export const playArrivalChime = () => {
  const c = getCtx();
  if (c.state === "suspended") c.resume().catch(() => {});
  playBell(c, 987.77, 0.0, 0.7, 0.35);   // ding
  playBell(c, 659.26, 0.32, 0.85, 0.32); // dong
};

// Overload buzz: short squarewave beep ~1.2 kHz, dipanggil saat BUZZER bit rising edge.
export const playOverloadBeep = () => {
  const c = getCtx();
  if (c.state === "suspended") c.resume().catch(() => {});
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "square";
  osc.frequency.value = 1180;
  osc.connect(gain).connect(c.destination);

  const t0 = c.currentTime;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(0.18, t0 + 0.005);
  gain.gain.setValueAtTime(0.18, t0 + 0.13);
  gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.18);
  osc.start(t0);
  osc.stop(t0 + 0.2);
};
