import type { Settings } from "../types";

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onResetAll: () => void;
}

function Toggle({
  checked,
  onChange,
  title,
  desc,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  desc: string;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className="flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition hover:bg-white/[0.07]"
    >
      <div className="flex-1">
        <div className="text-sm font-bold text-white">{title}</div>
        <div className="mt-0.5 text-xs text-white/50">{desc}</div>
      </div>
      <span
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 ${
          checked ? "bg-gradient-to-r from-fuchsia-500 to-indigo-500" : "bg-white/15"
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </span>
    </button>
  );
}

export default function SettingsPanel({ settings, onChange, onResetAll }: Props) {
  return (
    <div className="space-y-3">
      <Toggle
        checked={settings.sound}
        onChange={(v) => onChange({ ...settings, sound: v })}
        title="🔊 Звук"
        desc="Щелчки колесика и фанфары победы"
      />
      <Toggle
        checked={settings.autoRemove}
        onChange={(v) => onChange({ ...settings, autoRemove: v })}
        title="🎯 Режим выбывания"
        desc="Победитель автоматически убирается с колеса — удобно для жеребьёвки"
      />

      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-white">⏱ Длительность вращения</div>
            <div className="mt-0.5 text-xs text-white/50">Чем дольше, тем больше интриги</div>
          </div>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-sm font-bold tabular-nums text-white">
            {settings.duration} c
          </span>
        </div>
        <input
          type="range"
          min={2}
          max={12}
          step={1}
          value={settings.duration}
          onChange={(e) => onChange({ ...settings, duration: Number(e.target.value) })}
          className="range w-full"
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-xs leading-relaxed text-white/50">
        <div className="mb-2 text-sm font-bold text-white">⌨️ Горячие клавиши</div>
        <p>
          <kbd className="kbd">Пробел</kbd> или <kbd className="kbd">Enter</kbd> — крутить колесо
        </p>
        <p className="mt-1">
          <kbd className="kbd">Esc</kbd> — закрыть окно победителя
        </p>
        <p className="mt-2">Вес сектора (±) меняет его шанс и размер на колесе. Всё сохраняется в браузере автоматически.</p>
      </div>

      <button
        onClick={onResetAll}
        className="w-full rounded-2xl border border-rose-400/30 bg-rose-500/10 py-3 text-sm font-bold text-rose-300 transition hover:bg-rose-500/20"
      >
        Сбросить всё к начальному состоянию
      </button>
    </div>
  );
}
