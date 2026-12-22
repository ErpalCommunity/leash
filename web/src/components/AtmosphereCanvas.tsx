"use client";

import React, { useEffect, useRef } from "react";

/**
 * Subtle modern dark tech atmosphere:
 * - Soft drifting cool zinc / emerald micro-nodes
 * - Ultra-subtle grain overlay
 */
export function AtmosphereCanvas() {
  const sparkRef = useRef<HTMLCanvasElement>(null);
  const grainRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const grain = grainRef.current;
    if (grain) {
      const ctx = grain.getContext("2d");
      if (ctx) {
        const w = 160;
        const h = 160;
        grain.width = w;
        grain.height = h;
        const img = ctx.createImageData(w, h);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = Math.floor(Math.random() * 255);
          img.data[i] = v;
          img.data[i + 1] = v;
          img.data[i + 2] = v;
          img.data[i + 3] = 15;
        }
        ctx.putImageData(img, 0, 0);
      }
    }

    const canvas = sparkRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const particles = Array.from({ length: 28 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.4,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -(0.14 + Math.random() * 0.32),
      alpha: 0.1 + Math.random() * 0.32,
      emerald: idx % 4 === 0,
      phase: Math.random() * Math.PI * 2,
    }));

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx + Math.sin(t * 0.0006 + p.phase) * 0.1;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const pulse = 0.7 + 0.3 * Math.sin(t * 0.0018 + p.phase);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.5);
        if (p.emerald) {
          grad.addColorStop(0, `rgba(52, 211, 153, ${p.alpha * pulse})`);
          grad.addColorStop(1, "rgba(52, 211, 153, 0)");
        } else {
          grad.addColorStop(0, `rgba(244, 244, 245, ${p.alpha * pulse})`);
          grad.addColorStop(1, "rgba(244, 244, 245, 0)");
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4.5, 0, Math.PI * 2);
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
        className="pointer-events-none fixed inset-0 z-10 w-full h-full mix-blend-screen opacity-70"
      />
      <canvas
        ref={grainRef}
        aria-hidden="true"
        className="pointer-events-none fixed -inset-1/2 z-[60] w-[200%] h-[200%] opacity-[0.07] mix-blend-overlay film-grain"
        style={{ imageRendering: "pixelated" }}
      />
    </>
  );
}
