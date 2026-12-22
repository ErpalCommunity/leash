"use client";

import React, { useEffect, useRef } from "react";

/**
 * Dual-layer atmospheric canvas:
 * 1) Subtle 35mm analog film grain texture (fixed overlay)
 * 2) Drifting warm gold/parchment micro-embers (mix-blend-mode: screen)
 */
export function AtmosphereCanvas() {
  const sparkRef = useRef<HTMLCanvasElement>(null);
  const grainRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const grain = grainRef.current;
    if (grain) {
      const ctx = grain.getContext("2d");
      if (ctx) {
        const w = 180;
        const h = 180;
        grain.width = w;
        grain.height = h;
        const img = ctx.createImageData(w, h);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = Math.floor(Math.random() * 255);
          img.data[i] = v;
          img.data[i + 1] = v;
          img.data[i + 2] = v;
          img.data[i + 3] = 22;
        }
        ctx.putImageData(img, 0, 0);
      }
    }

    const canvas = sparkRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let raf = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const count = 34;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -(0.18 + Math.random() * 0.42),
      alpha: 0.12 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx + Math.sin(t * 0.0007 + p.phase) * 0.12;
        p.y += p.vy;
        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const flicker = 0.65 + 0.35 * Math.sin(t * 0.002 + p.phase);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        grad.addColorStop(0, `rgba(243, 219, 166, ${p.alpha * flicker})`);
        grad.addColorStop(0.5, `rgba(210, 173, 102, ${p.alpha * 0.35 * flicker})`);
        grad.addColorStop(1, "rgba(210, 173, 102, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={sparkRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 w-full h-full mix-blend-screen opacity-75"
      />
      <canvas
        ref={grainRef}
        aria-hidden="true"
        className="pointer-events-none fixed -inset-1/2 z-[60] w-[200%] h-[200%] opacity-[0.11] mix-blend-overlay film-grain"
        style={{ imageRendering: "pixelated" }}
      />
    </>
  );
}
