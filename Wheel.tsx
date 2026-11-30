import { useCallback, useEffect, useImperativeHandle, useRef } from "react";
import type { Ref } from "react";
import type { Item } from "../types";

const TAU = Math.PI * 2;
const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface WheelHandle {
  spin: () => void;
}

interface Props {
  items: Item[];
  duration: number;
  spinning: boolean;
  onStart: () => void;
  onTick: () => void;
  onFinish: (item: Item) => void;
  ref?: Ref<WheelHandle>;
}

interface Seg {
  item: Item;
  a0: number;
  a1: number;
}

function layout(items: Item[]): Seg[] {
  const total = items.reduce((s, i) => s + i.weight, 0) || 1;
  let acc = 0;
  return items.map((item) => {
    const a0 = (acc / total) * TAU;
    acc += item.weight;
    return { item, a0, a1: (acc / total) * TAU };
  });
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, amt: number) {
  const [r, g, b] = hexToRgb(hex);
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const f = (c: number) => Math.round((t - c) * p + c);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function pointerIndex(rot: number, segs: Seg[]) {
  const a = mod(-Math.PI / 2 - rot, TAU);
  for (let i = 0; i < segs.length; i++) {
    if (a >= segs[i].a0 && a < segs[i].a1) return i;
  }
  return segs.length - 1;
}

interface SpinState {
  t0: number;
  dur: number;
  from: number;
  total: number;
  winner: Item;
}

export default function Wheel({ items, duration, spinning, onStart, onTick, onFinish, ref }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const itemsRef = useRef(items);
  const cbRef = useRef({ onStart, onTick, onFinish, duration });
  useEffect(() => {
    itemsRef.current = items;
    cbRef.current = { onStart, onTick, onFinish, duration };
  });

  const st = useRef({
    rot: 0,
    spin: null as SpinState | null,
    kick: 0,
    lastIdx: -1,
    highlightId: null as string | null,
    size: 0,
    dpr: 1,
  });

  const spin = useCallback(() => {
    const s = st.current;
    const list = itemsRef.current;
    if (s.spin || list.length < 2) return;

    // Честный выбор победителя с учётом весов
    const segs = layout(list);
    const total = list.reduce((sum, i) => sum + i.weight, 0);
    let r = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < list.length; i++) {
      r -= list[i].weight;
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    const seg = segs[idx];
    const a = seg.a0 + (seg.a1 - seg.a0) * (0.1 + Math.random() * 0.8);
    const target = mod(-Math.PI / 2 - a, TAU);
    s.rot = mod(s.rot, TAU);
    const delta = mod(target - s.rot, TAU);
    const dur = cbRef.current.duration;
    const turns = 3 + Math.round(dur * 0.9);

    s.spin = {
      t0: performance.now(),
      dur: dur * 1000,
      from: s.rot,
      total: turns * TAU + delta,
      winner: seg.item,
    };
    s.highlightId = null;
    s.lastIdx = -1;
    cbRef.current.onStart();
  }, []);

  useImperativeHandle(ref, () => ({ spin }), [spin]);

  // Размер canvas
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      st.current.size = rect.width;
      st.current.dpr = dpr;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.width * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Главный цикл анимации
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = st.current;
      const list = itemsRef.current;
      const segs = layout(list);
      let finished: Item | null = null;

      if (s.spin) {
        const p = Math.min(1, (now - s.spin.t0) / s.spin.dur);
        const e = 1 - Math.pow(1 - p, 4); // easeOutQuart — плавное затухание
        s.rot = s.spin.from + s.spin.total * e;
        if (p >= 1) finished = s.spin.winner;
      } else {
        s.rot += dt * 0.07; // лёгкое «дыхание» колеса в покое
      }

      if (segs.length) {
        const idx = pointerIndex(s.rot, segs);
        if (idx !== s.lastIdx) {
          if (s.spin && s.lastIdx !== -1) {
            cbRef.current.onTick();
            s.kick = 1;
          }
          s.lastIdx = idx;
        }
      }
      s.kick *= Math.exp(-dt * 9);

      if (finished) {
        s.spin = null;
        s.rot = mod(s.rot, TAU);
        s.highlightId = finished.id;
        s.kick = 0;
        cbRef.current.onFinish(finished);
      }

      if (s.size > 0) {
        ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
        draw(ctx, s.size, now / 1000, s.rot, segs, s.kick, !!s.spin, s.highlightId);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const disabled = spinning || items.length < 2;

  return (
    <div ref={wrapRef} className="relative mx-auto aspect-square w-full max-w-[700px] select-none">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <button
        onClick={spin}
        disabled={disabled}
        aria-label="Крутить колесо"
        className="hub-btn absolute left-1/2 top-1/2 flex h-[15.5%] w-[15.5%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-amber-200/90 bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-700 text-[9px] font-black uppercase tracking-wider text-white shadow-[0_6px_24px_rgba(168,85,247,0.7)] transition-transform duration-200 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:from-slate-600 disabled:via-slate-700 disabled:to-slate-800 disabled:shadow-none sm:text-xs md:text-sm"
        data-idle={!disabled}
      >
        {spinning ? "···" : "Крути"}
      </button>
    </div>
  );
}

function draw(
  ctx: CanvasRenderingContext2D,
  S: number,
  time: number,
  rot: number,
  segs: Seg[],
  kick: number,
  spinning: boolean,
  highlightId: string | null
) {
  const cx = S / 2;
  const cy = S / 2;
  const R = S / 2 - S * 0.045;
  const rim = R * 0.095;
  const Rin = R - rim;
  const hubR = S * 0.0775;

  ctx.clearRect(0, 0, S, S);

  // Свечение
  const glow = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, S / 2);
  glow.addColorStop(0, "rgba(192,132,252,0.45)");
  glow.addColorStop(1, "rgba(192,132,252,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, S / 2, 0, TAU);
  ctx.fill();

  // Золотой обод
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = S * 0.03;
  ctx.shadowOffsetY = S * 0.01;
  const rimGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  rimGrad.addColorStop(0, "#fef3c7");
  rimGrad.addColorStop(0.3, "#f59e0b");
  rimGrad.addColorStop(0.55, "#fde68a");
  rimGrad.addColorStop(0.8, "#b45309");
  rimGrad.addColorStop(1, "#fcd34d");
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Тёмная подложка под секторами
  ctx.fillStyle = "#1e1b4b";
  ctx.beginPath();
  ctx.arc(cx, cy, Rin + 2, 0, TAU);
  ctx.fill();

  // Сектора
  if (segs.length === 0) {
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(cx, cy, Rin, 0, TAU);
    ctx.fill();
  }

  for (const seg of segs) {
    const { item, a0, a1 } = seg;
    const g = ctx.createRadialGradient(cx, cy, Rin * 0.12, cx, cy, Rin);
    g.addColorStop(0, shade(item.color, -0.38));
    g.addColorStop(0.6, item.color);
    g.addColorStop(1, shade(item.color, 0.12));
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, Rin, rot + a0, rot + a1);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    if (segs.length > 1) {
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = Math.max(1.5, S * 0.003);
      ctx.stroke();
    }

    if (highlightId === item.id) {
      ctx.fillStyle = `rgba(255,255,255,${0.18 + 0.16 * Math.sin(time * 7)})`;
      ctx.fill();
    }
  }

  // Подписи
  for (const seg of segs) {
    const { item, a0, a1 } = seg;
    const span = a1 - a0;
    const mid = rot + (a0 + a1) / 2;
    const fs = clamp(2 * Rin * 0.7 * Math.sin(Math.min(span, Math.PI) / 2) * 0.4, 10, S * 0.052);
    const maxW = Rin - hubR * 1.35 - S * 0.05;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(mid);
    ctx.font = `800 ${fs}px Manrope, system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const dark = luminance(item.color) > 0.68;
    ctx.fillStyle = dark ? "#111827" : "#ffffff";
    if (!dark) {
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 4;
    }
    let text = item.label;
    if (ctx.measureText(text).width > maxW) {
      while (text.length > 1 && ctx.measureText(text + "…").width > maxW) text = text.slice(0, -1);
      text += "…";
    }
    ctx.fillText(text, Rin - S * 0.03, 0);
    ctx.restore();
  }

  // Внутренняя тень у обода
  const inner = ctx.createRadialGradient(cx, cy, Rin * 0.85, cx, cy, Rin);
  inner.addColorStop(0, "rgba(0,0,0,0)");
  inner.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(cx, cy, Rin, 0, TAU);
  ctx.fill();

  // Лампочки на ободе
  const bulbs = 28;
  const br = R - rim / 2;
  for (let i = 0; i < bulbs; i++) {
    const a = (i / bulbs) * TAU - Math.PI / 2;
    const on = spinning ? (i + Math.floor(time * 14)) % 2 === 0 : (i + Math.floor(time * 2.2)) % 4 === 0;
    const x = cx + Math.cos(a) * br;
    const y = cy + Math.sin(a) * br;
    ctx.save();
    if (on) {
      ctx.shadowColor = "#fde047";
      ctx.shadowBlur = S * 0.02;
    }
    ctx.fillStyle = on ? "#fffbe0" : "#92400e";
    ctx.beginPath();
    ctx.arc(x, y, rim * 0.27, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Внутренний золотой ободок
  ctx.strokeStyle = "rgba(253,230,138,0.9)";
  ctx.lineWidth = S * 0.004;
  ctx.beginPath();
  ctx.arc(cx, cy, Rin, 0, TAU);
  ctx.stroke();

  // Ступица
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = S * 0.025;
  const hub = ctx.createRadialGradient(cx - hubR * 0.3, cy - hubR * 0.3, 2, cx, cy, hubR * 1.35);
  hub.addColorStop(0, "#fef3c7");
  hub.addColorStop(0.6, "#f59e0b");
  hub.addColorStop(1, "#92400e");
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(cx, cy, hubR * 1.3, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Стрелка-указатель
  const pivotY = cy - R + S * 0.004;
  const L = S * 0.098;
  const hr = S * 0.027;
  const phi = 0.5;
  ctx.save();
  ctx.translate(cx, pivotY);
  ctx.rotate(-kick * 0.55);
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = S * 0.012;
  ctx.shadowOffsetY = S * 0.004;
  ctx.beginPath();
  ctx.moveTo(0, L);
  ctx.lineTo(-hr * Math.cos(phi), hr * Math.sin(phi));
  ctx.arc(0, 0, hr, Math.PI - phi, TAU + phi, false);
  ctx.closePath();
  const pg = ctx.createLinearGradient(-hr, -hr, hr, L);
  pg.addColorStop(0, "#fda4af");
  pg.addColorStop(0.5, "#f43f5e");
  pg.addColorStop(1, "#9f1239");
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = S * 0.0045;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(0, 0, hr * 0.38, 0, TAU);
  ctx.fill();
  ctx.restore();
}
