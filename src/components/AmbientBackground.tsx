import { useEffect, useRef } from "react";
import { BackgroundMode } from "../types";

interface AmbientBackgroundProps {
  mode: BackgroundMode;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: number;
  phase: number;
}

export function AmbientBackground({ mode }: AmbientBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({
    x: -500,
    y: -500,
    targetX: -500,
    targetY: -500,
    active: false,
  });

  useEffect(() => {
    if (mode !== "dynamic") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const particleCount = Math.min(54, Math.max(28, Math.floor(width / 28)));
    const particles: Particle[] = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.12 - Math.random() * 0.24,
      radius: 1 + Math.random() * 1.9,
      alpha: 0.14 + Math.random() * 0.34,
      hue: Math.random() > 0.28 ? 160 : 192, // emerald or subtle teal-cyan
      phase: Math.random() * Math.PI * 2,
    }));

    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current.targetX = e.clientX;
      pointerRef.current.targetY = e.clientY;
      pointerRef.current.active = true;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 0.012;
      ctx.clearRect(0, 0, width, height);

      // Smooth cursor spotlight follow
      const ptr = pointerRef.current;
      ptr.x += (ptr.targetX - ptr.x) * 0.06;
      ptr.y += (ptr.targetY - ptr.y) * 0.06;

      if (ptr.active && ptr.x > -200 && ptr.y > -200) {
        const glow = ctx.createRadialGradient(
          ptr.x,
          ptr.y,
          0,
          ptr.x,
          ptr.y,
          360
        );
        glow.addColorStop(0, "rgba(16, 185, 129, 0.11)");
        glow.addColorStop(0.45, "rgba(20, 184, 166, 0.045)");
        glow.addColorStop(1, "rgba(7, 11, 17, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // Update and render drifting luminous particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(tick + p.phase) * 0.08;
        p.y += p.vy;

        // Subtle gentle repulsion/parallax near pointer
        if (ptr.active) {
          const dx = p.x - ptr.x;
          const dy = p.y - ptr.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            const force = (1 - dist / 140) * 0.35;
            p.x += (dx / dist) * force;
            p.y += (dy / dist) * force;
          }
        }

        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const twinkle = 0.72 + Math.sin(tick * 2.1 + p.phase) * 0.28;
        const alpha = p.alpha * twinkle;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 78%, 62%, ${alpha})`;
        ctx.fill();
      }

      // Subtle connecting filaments for nearby particles
      const maxLinkDist = 115;
      ctx.lineWidth = 0.75;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxLinkDist) {
            const lineAlpha = (1 - dist / maxLinkDist) * 0.08;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(52, 211, 153, ${lineAlpha})`;
            ctx.stroke();
          }
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [mode]);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Base obsidian depth gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 50% -10%, rgba(16, 185, 129, 0.14), rgba(7, 11, 17, 0) 65%), linear-gradient(180deg, #070B11 0%, #09101A 52%, #06090F 100%)",
        }}
      />

      {/* Slow drifting ambient aurora mesh blobs */}
      {mode !== "minimal" && (
        <>
          <div
            className={`absolute -top-44 -left-32 w-[560px] h-[560px] rounded-full blur-[120px] opacity-40 ${
              mode === "dynamic" ? "aurora-drift-a" : ""
            }`}
            style={{
              background:
                "radial-gradient(circle, rgba(16,185,129,0.28) 0%, rgba(13,148,136,0.08) 55%, rgba(0,0,0,0) 75%)",
            }}
          />
          <div
            className={`absolute top-1/3 -right-40 w-[520px] h-[520px] rounded-full blur-[130px] opacity-35 ${
              mode === "dynamic" ? "aurora-drift-b" : ""
            }`}
            style={{
              background:
                "radial-gradient(circle, rgba(20,184,166,0.24) 0%, rgba(56,189,248,0.10) 50%, rgba(0,0,0,0) 75%)",
            }}
          />
          <div
            className="absolute -bottom-52 left-1/3 w-[640px] h-[440px] rounded-full blur-[140px] opacity-25"
            style={{
              background:
                "radial-gradient(circle, rgba(16,185,129,0.18) 0%, rgba(15,23,42,0) 70%)",
            }}
          />
        </>
      )}

      {/* Subtle architectural dot-grid with vignette mask */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px)",
          backgroundSize: "30px 30px",
          maskImage:
            "radial-gradient(ellipse 85% 75% at 50% 25%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.25) 65%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 85% 75% at 50% 25%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.25) 65%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* Interactive HTML5 Canvas for luminous particles + cursor halo */}
      {mode === "dynamic" && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      )}
    </div>
  );
}
