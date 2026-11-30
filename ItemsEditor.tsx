import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Item } from "../types";
import { MAX_ITEMS, PALETTE, PRESETS, makeItem, makeItems } from "../presets";

interface Props {
  items: Item[];
  setItems: Dispatch<SetStateAction<Item[]>>;
  disabled: boolean;
}

export default function ItemsEditor({ items, setItems, disabled }: Props) {
  const [text, setText] = useState("");
  const [bulk, setBulk] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const total = items.reduce((s, i) => s + i.weight, 0) || 1;
  const full = items.length >= MAX_ITEMS;

  const add = () => {
    const label = text.trim();
    if (!label || full) return;
    setItems((prev) => [...prev, makeItem(label.slice(0, 40), prev.length)]);
    setText("");
  };

  const addBulk = () => {
    const labels = bulkText
      .split(/\n/)
      .map((l) => l.trim().slice(0, 40))
      .filter(Boolean);
    if (!labels.length) return;
    setItems((prev) => {
      const room = MAX_ITEMS - prev.length;
      const extra = labels.slice(0, room).map((l, i) => makeItem(l, prev.length + i));
      return [...prev, ...extra];
    });
    setBulkText("");
    setBulk(false);
  };

  const update = (id: string, patch: Partial<Item>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const remove = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  const shuffle = () =>
    setItems((prev) => {
      const a = [...prev];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    });

  const recolor = () => setItems((prev) => prev.map((i, idx) => ({ ...i, color: PALETTE[idx % PALETTE.length] })));

  return (
    <div className={disabled ? "pointer-events-none opacity-60" : ""}>
      {/* Пресеты */}
      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-white/40">Готовые наборы</p>
      <div className="mb-5 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => setItems(makeItems(p.labels))}
            className="chip rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-semibold text-white/80 transition hover:-translate-y-0.5 hover:border-fuchsia-400/60 hover:bg-fuchsia-500/20 hover:text-white"
          >
            <span className="mr-1">{p.emoji}</span>
            {p.title}
          </button>
        ))}
      </div>

      {/* Добавление */}
      <div className="mb-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          maxLength={40}
          placeholder={full ? "Достигнут лимит секторов" : "Новый сектор…"}
          disabled={full}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white placeholder-white/30 outline-none transition focus:border-fuchsia-400/70 focus:bg-white/10 focus:ring-4 focus:ring-fuchsia-500/10"
        />
        <button
          onClick={add}
          disabled={!text.trim() || full}
          className="rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-4 text-xl font-bold text-white shadow-lg shadow-fuchsia-500/20 transition hover:brightness-110 active:scale-95 disabled:opacity-40"
          aria-label="Добавить"
        >
          +
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
        <button onClick={shuffle} className="tool-btn">🔀 Перемешать</button>
        <button onClick={recolor} className="tool-btn">🎨 Цвета</button>
        <button onClick={() => setBulk((b) => !b)} className="tool-btn">📋 Списком</button>
        <button onClick={() => setItems([])} className="tool-btn hover:!border-rose-400/60 hover:!text-rose-300">
          🗑 Очистить
        </button>
        <span className="ml-auto text-white/40">
          {items.length}/{MAX_ITEMS}
        </span>
      </div>

      {bulk && (
        <div className="fade-up mb-3 rounded-2xl border border-white/10 bg-white/5 p-3">
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={4}
            placeholder={"Каждый вариант с новой строки:\nАня\nБорис\nВика"}
            className="w-full resize-none rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-fuchsia-400/70"
          />
          <button
            onClick={addBulk}
            className="mt-2 w-full rounded-xl bg-white/10 py-2 text-sm font-bold text-white transition hover:bg-white/20"
          >
            Добавить в колесо
          </button>
        </div>
      )}

      {/* Список */}
      {items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-white/50">
          Колесо пустое. Добавьте сектора или выберите готовый набор 👆
        </div>
      )}
      {items.length === 1 && (
        <div className="mb-2 rounded-xl bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-200">
          Нужно минимум 2 сектора, чтобы крутить колесо.
        </div>
      )}

      <ul className="scroll-thin max-h-[420px] space-y-2 overflow-y-auto pr-1">
        {items.map((item) => (
          <li
            key={item.id}
            className="row-in group flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2 transition hover:border-white/20 hover:bg-white/[0.07]"
          >
            <label
              className="relative h-9 w-9 shrink-0 cursor-pointer rounded-xl ring-2 ring-white/20 transition hover:scale-110"
              style={{ background: item.color }}
              title="Изменить цвет"
            >
              <input
                type="color"
                value={item.color}
                onChange={(e) => update(item.id, { color: e.target.value })}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>
            <input
              value={item.label}
              maxLength={40}
              onChange={(e) => update(item.id, { label: e.target.value })}
              className="min-w-0 flex-1 bg-transparent px-1 text-sm font-semibold text-white outline-none"
            />
            <div className="flex shrink-0 items-center gap-1 rounded-xl bg-black/20 p-0.5" title="Вес — шанс выпадения">
              <button
                onClick={() => update(item.id, { weight: Math.max(1, item.weight - 1) })}
                className="h-6 w-6 rounded-lg text-sm font-bold text-white/70 transition hover:bg-white/10"
              >
                −
              </button>
              <span className="w-12 text-center text-[11px] font-bold tabular-nums text-white/80">
                {Math.round((item.weight / total) * 100)}%
              </span>
              <button
                onClick={() => update(item.id, { weight: Math.min(10, item.weight + 1) })}
                className="h-6 w-6 rounded-lg text-sm font-bold text-white/70 transition hover:bg-white/10"
              >
                +
              </button>
            </div>
            <button
              onClick={() => remove(item.id)}
              className="h-8 w-8 shrink-0 rounded-lg text-white/30 transition hover:bg-rose-500/20 hover:text-rose-300"
              aria-label="Удалить"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
