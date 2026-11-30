import { useMemo } from "react";
import type { HistoryEntry } from "../types";

interface Props {
  history: HistoryEntry[];
  onClear: () => void;
}

const fmt = (t: number) =>
  new Date(t).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default function History({ history, onClear }: Props) {
  const stats = useMemo(() => {
    const map = new Map<string, { label: string; color: string; count: number }>();
    for (const h of history) {
      const cur = map.get(h.label);
      if (cur) cur.count++;
      else map.set(h.label, { label: h.label, color: h.color, count: 1 });
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [history]);

  if (history.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
        <div className="mb-2 text-4xl">📜</div>
        <p className="text-sm text-white/50">Пока пусто. Крутните колесо — результаты появятся здесь.</p>
      </div>
    );
  }

  const max = stats[0]?.count ?? 1;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-widest text-white/40">Статистика · {history.length} спинов</p>
        <button onClick={onClear} className="text-xs font-semibold text-white/40 transition hover:text-rose-300">
          Очистить
        </button>
      </div>

      <div className="mb-5 space-y-2">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3 text-sm">
            <span className="w-24 shrink-0 truncate font-semibold text-white/80">{s.label}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="bar h-full rounded-full"
                style={{ width: `${(s.count / max) * 100}%`, background: s.color }}
              />
            </div>
            <span className="w-6 text-right text-xs font-bold tabular-nums text-white/60">{s.count}</span>
          </div>
        ))}
      </div>

      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-white/40">Последние результаты</p>
      <ul className="scroll-thin max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
        {history.slice(0, 50).map((h, i) => (
          <li
            key={h.id}
            className="row-in flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-2 text-sm"
          >
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: h.color }} />
            <span className="flex-1 truncate font-semibold text-white/90">{h.label}</span>
            {i === 0 && <span className="rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-bold text-fuchsia-300">NEW</span>}
            <span className="text-xs tabular-nums text-white/35">{fmt(h.at)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
