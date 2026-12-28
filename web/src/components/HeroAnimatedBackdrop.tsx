"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Homepage hero backdrop.
 *
 * Layered, back to front:
 *  1. Optional reference clip — drop a locally-owned MP4 at
 *     `public/media/hero-bg.mp4` and it plays muted/looped behind everything.
 *  2. The animated Lady Justice courtroom still (`hero-justice-frame.jpg`) with
 *     a slow Ken Burns push showing the upright figure and her scales.
 *  3. A canvas of drifting gold dust and a sweeping diagonal courtroom light shaft.
 */
export function HeroAnimatedBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasVideo, setHasVideo] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/media/hero-bg.mp4", { method: "HEAD" })
      .then((res) => {
        if (active && res.ok) setHasVideo(true);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const particles = Array.from({ length: 46 }, (_, idx) => ({
      x: ((idx * 73) % 1000) / 1000,
      y: ((idx * 137) % 1000) / 1000,
      r: 0.9 + (idx % 4) * 0.6,
      vx: 0.00018 + (idx % 5) * 0.00005,
      vy: -0.00012 - (idx % 3) * 0.00005,
      alpha: 0.16 + (idx % 5) * 0.09,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 320);
      height = Math.max(rect.height, 240);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let t = 0;
    const draw = () => {
      t += 0.012;
      ctx.clearRect(0, 0, width, height);

      // Sweeping diagonal courtroom light
      const rayShift = Math.sin(t * 0.65) * width * 0.04;
      const beam = ctx.createLinearGradient(0, 0, width * 0.72 + rayShift, height);
      beam.addColorStop(0, "rgba(223, 184, 100, 0.13)");
      beam.addColorStop(0.45, "rgba(194, 147, 59, 0.04)");
      beam.addColorStop(1, "rgba(10, 27, 52, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(width * 0.42 + rayShift, 0);
      ctx.lineTo(width * 0.85 + rayShift, height);
      ctx.lineTo(width * 0.12, height);
      ctx.closePath();
      ctx.fill();

      // Warm aura behind the scales
      const auraX = width * 0.76;
      const auraY = height * 0.45;
      const pulse = 1 + Math.sin(t * 1.1) * 0.06;
      const aura = ctx.createRadialGradient(auraX, auraY, 8, auraX, auraY, Math.min(width, height) * 0.42 * pulse);
      aura.addColorStop(0, "rgba(223, 184, 100, 0.14)");
      aura.addColorStop(0.55, "rgba(14, 124, 123, 0.07)");
      aura.addColorStop(1, "rgba(7, 20, 38, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Gold dust
      for (const p of particles) {
        p.x = (p.x + p.vx) % 1;
        p.y = (p.y + p.vy + 1) % 1;
        const px = p.x * width;
        const py = p.y * height;
        const twinkle = 0.65 + 0.35 * Math.sin(t * 2.2 + px * 0.02);
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(223, 184, 100, ${(p.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(draw);
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-[#071426]">
      {hasVideo ? (
        <video
          autoPlay
          loop
          muted
          playsInline
          poster="/media/hero-justice-frame.jpg"
          className="absolute inset-0 h-full w-full object-cover object-[76%_12%] opacity-80 sm:object-[78%_15%] md:object-right"
        >
          <source src="/media/hero-bg.mp4" type="video/mp4" />
        </video>
      ) : (
        <img
          src="/media/hero-justice-frame.jpg"
          alt=""
          className="absolute inset-0 h-full w-full animate-ken-burns origin-[76%_35%] object-cover object-[76%_12%] opacity-80 sm:object-[78%_15%] md:object-right"
        />
      )}

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Mobile / Inspect scrim: vertical gradient preserves the upright Lady Justice statue & balance */}
      <div
        className="absolute inset-0 md:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(7,20,38,0.26) 0%, rgba(10,27,52,0.44) 38%, rgba(7,20,38,0.84) 76%, rgba(7,20,38,0.95) 100%)",
        }}
      />

      {/* Desktop scrim: keeps copy legible on the left while Lady Justice stands bright on the right */}
      <div
        className="hidden md:block absolute inset-0"
        style={{
          background:
            "linear-gradient(96deg, rgba(7,20,38,0.94) 0%, rgba(10,27,52,0.82) 44%, rgba(10,27,52,0.22) 74%, rgba(7,20,38,0.46) 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-28"
        style={{ background: "linear-gradient(to top, rgba(7,20,38,0.9), transparent)" }}
      />
    </div>
  );
}
