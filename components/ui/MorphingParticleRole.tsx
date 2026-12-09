"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";

interface MorphingParticleRoleProps {
  primaryText?: string;
  secondaryText?: string;
  className?: string;
}

interface MorphShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  v0x: number;
  v0y: number;
  v1x: number;
  v1y: number;
  v2x: number;
  v2y: number;
  angle: number;
  vAngle: number;
  flutterPhase: number;
  flutterSpeed: number;
  color: string;
  stagger: number;
}

function sampleGlyphPoints(
  text: string,
  rect: DOMRect,
  fontSizePx: number,
  lineHeightPx: number,
  fontFamily: string
): { x: number; y: number }[] {
  const w = Math.max(10, Math.round(rect.width));
  const h = Math.max(10, Math.round(rect.height));

  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const ctx = off.getContext("2d");
  if (!ctx) return [];

  ctx.clearRect(0, 0, w, h);
  ctx.font = `400 ${fontSizePx}px ${fontFamily}`;
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "right";
  ctx.textBaseline = "top";

  const lines = text.split("\n");
  lines.forEach((line, idx) => {
    ctx.fillText(line.toUpperCase(), w, idx * lineHeightPx);
  });

  const data = ctx.getImageData(0, 0, w, h).data;
  const pts: { x: number; y: number }[] = [];

  const step = 3;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (data[(y * w + x) * 4 + 3] > 128) {
        pts.push({
          x: rect.left + x + step * 0.5,
          y: rect.top + y + step * 0.5,
        });
      }
    }
  }

  return pts;
}

export default function MorphingParticleRole({
  primaryText = "FULL STACK\nWEB & MOBILE\nDEVELOPER",
  secondaryText = "MOBILE APP\nDEV",
  className = "",
}: MorphingParticleRoleProps) {
  const primaryRef = useRef<HTMLParagraphElement>(null);
  const secondaryRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const shardsRef = useRef<MorphShard[]>([]);
  const latchedRoleRef = useRef<"primary" | "secondary">("primary");
  const morphProgressRef = useRef<number>(0); // 0 = idle at latchedRole, 0..1 = animating transition
  const isMorphingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cooldownRef = useRef<number>(0);
  const animRef = useRef<number | null>(null);

  const [displayedRole, setDisplayedRole] = useState<"primary" | "secondary">("primary");
  const [isMorphingUI, setIsMorphingUI] = useState<boolean>(false);

  const startTransition = useCallback(
    (cursorX: number, cursorY: number, swipeVx: number, swipeVy: number) => {
      if (isMorphingRef.current || cooldownRef.current > 0) return;

      const elA = primaryRef.current;
      const elB = secondaryRef.current;
      const canvas = canvasRef.current;
      if (!elA || !elB || !canvas) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);

      const rectA = elA.getBoundingClientRect();
      const rectB = elB.getBoundingClientRect();
      const styleA = window.getComputedStyle(elA);
      const styleB = window.getComputedStyle(elB);

      const ptsA = sampleGlyphPoints(
        primaryText,
        rectA,
        parseFloat(styleA.fontSize) || 64,
        parseFloat(styleA.lineHeight) || 56,
        styleA.fontFamily
      );
      const ptsB = sampleGlyphPoints(
        secondaryText,
        rectB,
        parseFloat(styleB.fontSize) || 64,
        parseFloat(styleB.lineHeight) || 56,
        styleB.fontFamily
      );

      if (ptsA.length === 0 || ptsB.length === 0) return;

      ptsA.sort((p1, p2) => (Math.abs(p1.y - p2.y) < 12 ? p1.x - p2.x : p1.y - p2.y));
      ptsB.sort((p1, p2) => (Math.abs(p1.y - p2.y) < 12 ? p1.x - p2.x : p1.y - p2.y));

      const fromPrimary = latchedRoleRef.current === "primary";
      const nextRole: "primary" | "secondary" = fromPrimary ? "secondary" : "primary";

      const totalCount = Math.min(Math.max(ptsA.length, ptsB.length), 3400);
      const palette = ["#FFFFFF", "#F6F6F6", "#E2E2E2", "#CFCFCF"];
      const shards: MorphShard[] = [];

      const mag = Math.hypot(swipeVx, swipeVy);
      const dirX = mag > 1 ? swipeVx / mag : 0.85;
      const dirY = mag > 1 ? swipeVy / mag : -0.2;

      for (let i = 0; i < totalCount; i++) {
        const a = ptsA[Math.floor((i / totalCount) * ptsA.length)];
        const b = ptsB[Math.floor((i / totalCount) * ptsB.length)];

        const origin = fromPrimary ? a : b;
        const distCursor = Math.hypot(origin.x - cursorX, origin.y - cursorY);
        const stagger = Math.min(distCursor / 480, 0.28);

        const r1 = 1.7 + Math.random() * 1.4;
        const r2 = 1.7 + Math.random() * 1.4;
        const r3 = 1.7 + Math.random() * 1.4;
        const theta = Math.random() * Math.PI * 2;

        const awayAngle = Math.atan2(origin.y - cursorY, origin.x - cursorX);
        const speed = 3.2 + Math.random() * 7.5;

        shards.push({
          x: origin.x,
          y: origin.y,
          vx: (Math.cos(awayAngle) * 0.45 + dirX * 0.75 + 0.45) * speed,
          vy: (Math.sin(awayAngle) * 0.55 + dirY * 0.65 + (Math.random() - 0.5) * 0.7) * speed,
          ax: a.x,
          ay: a.y,
          bx: b.x,
          by: b.y,
          v0x: Math.cos(theta) * r1,
          v0y: Math.sin(theta) * r1,
          v1x: Math.cos(theta + 2.1 + (Math.random() - 0.5) * 0.4) * r2,
          v1y: Math.sin(theta + 2.1 + (Math.random() - 0.5) * 0.4) * r2,
          v2x: Math.cos(theta + 4.2 + (Math.random() - 0.5) * 0.4) * r3,
          v2y: Math.sin(theta + 4.2 + (Math.random() - 0.5) * 0.4) * r3,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 0.2,
          flutterPhase: Math.random() * Math.PI * 2,
          flutterSpeed: 0.12 + Math.random() * 0.14,
          color: palette[i % palette.length],
          stagger,
        });
      }

      shardsRef.current = shards;
      latchedRoleRef.current = nextRole;
      morphProgressRef.current = 0;
      isMorphingRef.current = true;
      setIsMorphingUI(true);
    },
    [primaryText, secondaryText]
  );

  useEffect(() => {
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (cooldownRef.current > 0) {
        cooldownRef.current = Math.max(0, cooldownRef.current - dt);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");

      if (canvas && ctx && isMorphingRef.current) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.width / dpr;
        const h = canvas.height / dpr;

        // Smooth ~1.15s transition so scatter & reassembly feel fluid, never abrupt
        morphProgressRef.current = Math.min(1, morphProgressRef.current + dt * 0.88);
        const p = morphProgressRef.current;

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        const targetIsSecondary = latchedRoleRef.current === "secondary";
        const shards = shardsRef.current;

        for (let i = 0; i < shards.length; i++) {
          const s = shards[i];

          const localT = Math.max(
            0,
            Math.min(1, (p - s.stagger) / Math.max(0.15, 1 - s.stagger))
          );

          const destX = targetIsSecondary ? s.bx : s.ax;
          const destY = targetIsSecondary ? s.by : s.ay;

          if (localT < 0.36) {
            // Smooth scatter drift across right space
            s.x += s.vx * dt * 36;
            s.y += s.vy * dt * 36;
            s.vx *= 0.94;
            s.vy *= 0.94;
          } else {
            // Smooth cubic ease-in-out glide directly onto destination letter pixels
            const pullT = (localT - 0.36) / 0.64;
            const smoothEase =
              pullT < 0.5
                ? 4 * pullT * pullT * pullT
                : 1 - Math.pow(-2 * pullT + 2, 3) / 2;

            s.x += (destX - s.x) * (0.12 + smoothEase * 0.38);
            s.y += (destY - s.y) * (0.12 + smoothEase * 0.38);
          }

          const scatterAmp = Math.sin(localT * Math.PI);
          s.angle += s.vAngle * scatterAmp;
          s.flutterPhase += s.flutterSpeed;
          const flipScale = 0.45 + 0.55 * Math.abs(Math.cos(s.flutterPhase * scatterAmp));

          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.angle * scatterAmp);
          ctx.scale(1, flipScale);

          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.moveTo(s.v0x, s.v0y);
          ctx.lineTo(s.v1x, s.v1y);
          ctx.lineTo(s.v2x, s.v2y);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }

        ctx.restore();

        // Once shards settle onto the new text, hand off smoothly to crisp plain text
        if (p >= 1) {
          for (let i = 0; i < shards.length; i++) {
            const s = shards[i];
            s.x = targetIsSecondary ? s.bx : s.ax;
            s.y = targetIsSecondary ? s.by : s.ay;
          }
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          isMorphingRef.current = false;
          cooldownRef.current = 0.25;
          setDisplayedRole(latchedRoleRef.current);
          setIsMorphingUI(false);
        }
      }

      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, []);

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    const vx = e.clientX - lastPointerRef.current.x || 12;
    const vy = e.clientY - lastPointerRef.current.y || -2;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    startTransition(e.clientX, e.clientY, vx, vy);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const vx = e.clientX - lastPointerRef.current.x;
    const vy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    // Also trigger if cursor sweeps across the text without a fresh enter event
    if (!isMorphingRef.current && Math.hypot(vx, vy) > 2) {
      startTransition(e.clientX, e.clientY, vx, vy);
    }
  };

  const renderLines = (text: string) =>
    text.split("\n").map((line, idx, arr) => (
      <React.Fragment key={`${line}-${idx}`}>
        {line}
        {idx < arr.length - 1 && <br />}
      </React.Fragment>
    ));

  const showPrimaryPlain = !isMorphingUI && displayedRole === "primary";
  const showSecondaryPlain = !isMorphingUI && displayedRole === "secondary";

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-30 w-screen h-screen"
      />

      <div
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        className={`relative z-20 pointer-events-auto cursor-pointer select-none ${className}`}
      >
        <div className="relative text-right">
          <p
            ref={primaryRef}
            style={{ fontFamily: "var(--font-anton), sans-serif" }}
            className={`text-4xl sm:text-5xl md:text-6xl lg:text-[4.15rem] uppercase leading-[0.88] tracking-[0.02em] text-white transition-opacity duration-200 ${
              showPrimaryPlain ? "opacity-100" : "opacity-0"
            }`}
          >
            {renderLines(primaryText)}
          </p>

          <p
            ref={secondaryRef}
            style={{ fontFamily: "var(--font-anton), sans-serif" }}
            className={`absolute top-0 right-0 text-right text-4xl sm:text-5xl md:text-6xl lg:text-[4.15rem] uppercase leading-[0.88] tracking-[0.02em] text-white transition-opacity duration-200 ${
              showSecondaryPlain ? "opacity-100" : "opacity-0"
            }`}
          >
            {renderLines(secondaryText)}
          </p>
        </div>
      </div>
    </>
  );
}