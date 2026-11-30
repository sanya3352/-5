import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  life: number;
  shape: number;
}

const COLORS = ["#f43f5e", "#f59e0b", "#fde047", "#34d399", "#38bdf8", "#a78bfa", "#f472b6", "#ffffff"];

interface Props {
  /** Меняйте значение, чтобы запустить новый залп */
  trigger: number;
  color?: string;
}

export default function Confetti({ trigger, color }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const raf = useRef(0);
  const running = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    if (trigger === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = color ? [color, ...COLORS] : COLORS;
    const W = canvas.width;
    const H = canvas.height;

    const burst = (x: number, y: number, angle: number, count: number, power: number) => {
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * 1.1;
        const v = power * (0.45 + Math.random() * 0.7);
        particles.current.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          w: 6 + Math.random() * 8,
          h: 4 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.4,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 1,
          shape: Math.floor(Math.random() * 3),
        });
      }
    };

    burst(W * 0.05, H * 0.85, -Math.PI / 3, 90, 22);
    burst(W * 0.95, H * 0.85, (-2 * Math.PI) / 3, 90, 22);
    burst(W * 0.5, H * 0.45, -Math.PI / 2, 70, 17);

    if (running.current) return;
    running.current = true;

    const step = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const list = particles.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.vy += 0.38;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= 0.0085;
        if (p.life <= 0 || p.y > canvas.height + 40) {
          list.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life * 2);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.rot * 2.3));
        ctx.fillStyle = p.color;
        if (p.shape === 0) {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else if (p.shape === 1) {
          ctx.beginPath();
          ctx.arc(0, 0, p.h * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -p.h);
          ctx.lineTo(p.w / 2, p.h / 2);
          ctx.lineTo(-p.w / 2, p.h / 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      if (list.length > 0) {
        raf.current = requestAnimationFrame(step);
      } else {
        running.current = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    raf.current = requestAnimationFrame(step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[60]" aria-hidden />;
}
