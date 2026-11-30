import { useEffect, useState } from "react";
import type { Item } from "../types";

interface Props {
  winner: Item | null;
  canRemove: boolean;
  onClose: () => void;
  onAgain: () => void;
  onRemove: () => void;
}

export default function WinnerModal({ winner, canRemove, onClose, onAgain, onRemove }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!winner) return;
    setCopied(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [winner, onClose]);

  if (!winner) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`🎡 Колесо Фортуны выбрало: ${winner.label}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pop-in relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/15 bg-[#14102f]/95 p-8 text-center shadow-2xl"
        style={{ boxShadow: `0 0 80px ${winner.color}55, 0 30px 80px rgba(0,0,0,0.6)` }}
      >
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{ background: winner.color }}
        />
        <div className="relative">
          <div className="bounce-y mb-2 text-6xl">🎉</div>
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-white/50">Выпало</p>
          <h2
            className="font-display mt-3 break-words text-4xl font-black leading-tight sm:text-5xl"
            style={{ color: winner.color, textShadow: `0 0 40px ${winner.color}88` }}
          >
            {winner.label || "—"}
          </h2>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <button
              onClick={onAgain}
              className="col-span-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500 py-3.5 text-base font-black text-white shadow-lg shadow-fuchsia-500/30 transition hover:brightness-110 active:scale-[0.98]"
            >
              🎡 Крутить ещё раз
            </button>
            <button
              onClick={copy}
              className="rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-white/80 transition hover:bg-white/10"
            >
              {copied ? "✓ Скопировано" : "📋 Копировать"}
            </button>
            {canRemove ? (
              <button
                onClick={onRemove}
                className="rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-white/80 transition hover:border-rose-400/50 hover:bg-rose-500/15"
              >
                ✂️ Убрать с колеса
              </button>
            ) : (
              <button
                onClick={onClose}
                className="rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-white/80 transition hover:bg-white/10"
              >
                Закрыть
              </button>
            )}
          </div>
          {canRemove && (
            <button onClick={onClose} className="mt-4 text-sm font-semibold text-white/40 transition hover:text-white/80">
              Закрыть
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
