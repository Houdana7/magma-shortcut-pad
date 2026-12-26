let sharedCtx: AudioContext | null = null;

export function playTimerChime(volumePercent: number): boolean {
  if (volumePercent <= 0) return false;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;
    if (!sharedCtx || sharedCtx.state === "closed") {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume();
    }
    const ctx = sharedCtx;
    const norm = Math.max(0, Math.min(1, volumePercent / 100));
    const peak = Math.max(0.0005, Math.pow(norm, 1.8) * 0.28);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(peak, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.6);
    });
    return true;
  } catch {
    return false;
  }
}

export function getVolumeLabel(volume: number, muted: boolean): string {
  if (muted || volume <= 0) return "0%（無音）";
  if (volume <= 20) return `${volume}%（極小・安心）`;
  if (volume <= 55) return `${volume}%（控えめ）`;
  if (volume <= 85) return `${volume}%（標準）`;
  return `${volume}%（大きめ）`;
}
