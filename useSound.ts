import { useCallback, useEffect, useRef } from "react";

/** Звуки на Web Audio API — без внешних файлов */
export function useSound(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const enabledRef = useRef(enabled);
  const lastTick = useRef(0);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const getCtx = useCallback(() => {
    if (!enabledRef.current) return null;
    try {
      if (!ctxRef.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        ctxRef.current = new AC();
      }
      if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
      return ctxRef.current;
    } catch {
      return null;
    }
  }, []);

  const tone = useCallback(
    (freq: number, start: number, dur: number, type: OscillatorType, vol: number) => {
      const ctx = getCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + start;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    [getCtx]
  );

  /** Щелчок «колышка» */
  const tick = useCallback(() => {
    const now = performance.now();
    if (now - lastTick.current < 28) return;
    lastTick.current = now;
    tone(520 + Math.random() * 120, 0, 0.05, "triangle", 0.16);
  }, [tone]);

  /** Звук старта */
  const start = useCallback(() => {
    tone(220, 0, 0.18, "sawtooth", 0.05);
    tone(330, 0.07, 0.2, "sawtooth", 0.05);
  }, [tone]);

  /** Фанфары победы */
  const win = useCallback(() => {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      tone(n, i * 0.11, 0.35, "triangle", 0.18);
      tone(n * 2, i * 0.11, 0.25, "sine", 0.05);
    });
  }, [tone]);

  return { tick, start, win };
}
