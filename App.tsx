import { useCallback, useEffect, useRef, useState } from "react";
import Wheel from "./components/Wheel";
import type { WheelHandle } from "./components/Wheel";
import Confetti from "./components/Confetti";
import Background from "./components/Background";
import ItemsEditor from "./components/ItemsEditor";
import History from "./components/History";
import SettingsPanel from "./components/SettingsPanel";
import WinnerModal from "./components/WinnerModal";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useSound } from "./hooks/useSound";
import { DEFAULT_ITEMS, uid } from "./presets";
import type { HistoryEntry, Item, Settings } from "./types";

type Tab = "items" | "history" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "items", label: "Сектора", icon: "🎨" },
  { id: "history", label: "История", icon: "📜" },
  { id: "settings", label: "Настройки", icon: "⚙️" },
];

const DEFAULT_SETTINGS: Settings = { sound: true, autoRemove: false, duration: 6 };

export default function App() {
  const [items, setItems] = useLocalStorage<Item[]>("wof.items", DEFAULT_ITEMS);
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>("wof.history", () => []);
  const [settings, setSettings] = useLocalStorage<Settings>("wof.settings", () => DEFAULT_SETTINGS);

  const [tab, setTab] = useState<Tab>("items");
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Item | null>(null);
  const [confetti, setConfetti] = useState(0);

  const wheelRef = useRef<WheelHandle>(null);
  const sound = useSound(settings.sound);

  const canSpin = items.length >= 2 && !spinning && !winner;

  const handleStart = useCallback(() => {
    setSpinning(true);
    sound.start();
  }, [sound]);

  const handleFinish = useCallback(
    (item: Item) => {
      setSpinning(false);
      setWinner(item);
      setConfetti((c) => c + 1);
      setHistory((h) => [{ id: uid(), label: item.label, color: item.color, at: Date.now() }, ...h].slice(0, 200));
      sound.win();
    },
    [setHistory, sound]
  );

  const closeModal = useCallback(
    (remove = false) => {
      if (winner && (remove || settings.autoRemove) && items.length > 2) {
        const id = winner.id;
        setItems((prev) => prev.filter((i) => i.id !== id));
      }
      setWinner(null);
    },
    [winner, settings.autoRemove, items.length, setItems]
  );

  const spinAgain = () => {
    closeModal();
    setTimeout(() => wheelRef.current?.spin(), 350);
  };

  // Горячие клавиши
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target !== document.body) return;
      if ((e.code === "Space" || e.key === "Enter") && canSpin) {
        e.preventDefault();
        wheelRef.current?.spin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canSpin]);

  const resetAll = () => {
    if (!window.confirm("Сбросить сектора, историю и настройки?")) return;
    setItems(DEFAULT_ITEMS());
    setHistory([]);
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <div className="relative min-h-screen font-sans text-white">
      <Background />
      <Confetti trigger={confetti} color={winner?.color} />

      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 pt-6 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-2xl shadow-lg shadow-amber-500/30">
            <span className="spin-slow inline-block">🎡</span>
          </div>
          <div className="leading-tight">
            <div className="font-display text-lg font-extrabold tracking-wide">FORTUNA</div>
            <div className="text-xs text-white/40">колесо судьбы онлайн</div>
          </div>
        </div>
        <button
          onClick={() => setSettings((s) => ({ ...s, sound: !s.sound }))}
          className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white/80 backdrop-blur transition hover:bg-white/10"
          aria-label="Переключить звук"
        >
          {settings.sound ? "🔊 Звук вкл" : "🔇 Звук выкл"}
        </button>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start lg:gap-12 lg:pt-10">
        {/* Колесо */}
        <section className="fade-up">
          <h1 className="font-display shimmer-text mb-6 text-center text-4xl font-black leading-tight sm:text-5xl lg:text-left lg:text-6xl">
            Колесо
            <br className="hidden lg:block" /> Фортуны
          </h1>

          <div className="relative">
            <Wheel
              ref={wheelRef}
              items={items}
              duration={settings.duration}
              spinning={spinning}
              onStart={handleStart}
              onTick={sound.tick}
              onFinish={handleFinish}
            />
            {items.length < 2 && (
              <div className="absolute inset-x-0 bottom-[8%] mx-auto w-fit max-w-[80%] rounded-2xl bg-black/70 px-5 py-3 text-center text-sm font-semibold text-amber-200 backdrop-blur">
                Добавьте минимум 2 сектора ✨
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-col items-center gap-3">
            <button
              onClick={() => wheelRef.current?.spin()}
              disabled={!canSpin}
              className="spin-cta relative overflow-hidden rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 px-12 py-4 text-lg font-black uppercase tracking-widest text-white shadow-xl shadow-orange-500/30 transition hover:scale-105 active:scale-95 disabled:scale-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              {spinning ? "Крутится…" : "Крутить колесо"}
            </button>
            <p className="text-xs text-white/35">
              или нажмите <kbd className="kbd">Пробел</kbd>
            </p>
          </div>
        </section>

        {/* Панель */}
        <aside className="fade-up delay-1 rounded-[2rem] border border-white/10 bg-white/[0.05] p-4 shadow-2xl backdrop-blur-xl sm:p-6">
          <div className="relative mb-5 grid grid-cols-3 rounded-2xl bg-black/25 p-1">
            <span
              className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-xl bg-gradient-to-r from-fuchsia-500/80 to-indigo-500/80 shadow-lg transition-transform duration-300 ease-out"
              style={{ transform: `translateX(${TABS.findIndex((t) => t.id === tab) * 100}%)` }}
            />
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`relative z-10 rounded-xl py-2.5 text-sm font-bold transition-colors ${
                  tab === t.id ? "text-white" : "text-white/50 hover:text-white/80"
                }`}
              >
                <span className="mr-1">{t.icon}</span>
                <span className="hidden sm:inline">{t.label}</span>
                {t.id === "history" && history.length > 0 && (
                  <span className="ml-1 rounded-full bg-white/20 px-1.5 text-[10px]">{history.length}</span>
                )}
              </button>
            ))}
          </div>

          <div key={tab} className="fade-up">
            {tab === "items" && <ItemsEditor items={items} setItems={setItems} disabled={spinning} />}
            {tab === "history" && <History history={history} onClear={() => setHistory([])} />}
            {tab === "settings" && <SettingsPanel settings={settings} onChange={setSettings} onResetAll={resetAll} />}
          </div>
        </aside>
      </main>

      <footer className="pb-8 text-center text-xs text-white/30">
        Сделано с ❤️ · React + Vite + Tailwind · Результат выбирается честно и случайно
      </footer>

      <WinnerModal
        winner={winner}
        canRemove={items.length > 2}
        onClose={() => closeModal()}
        onAgain={spinAgain}
        onRemove={() => closeModal(true)}
      />
    </div>
  );
}
