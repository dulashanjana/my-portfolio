"use client";

import React, { useRef, useEffect } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import CurvedProjectsShowcase from "@/components/ui/CurvedProjectsShowcase";

// Edit this hex code in VS Code (using the color swatch next to it) to change the background scrolling text color
const GHOST_TEXT_COLOR = "#575757";

function ParticleSwirlAndSpotlightCanvas({
  scrollProgress,
  mode,
}: {
  scrollProgress: number;
  mode: "about" | "spotlight";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = (canvas.width = canvas.offsetWidth * dpr);
    let height = (canvas.height = canvas.offsetHeight * dpr);

    // Offscreen feathered & edge-softened ground layer canvas
    const groundLayer = document.createElement("canvas");
    const groundCtx = groundLayer.getContext("2d")!;
    let groundReady = false;

    const prepareGroundImage = (img: HTMLImageElement) => {
      const isVertical = img.height > img.width;
      const srcW = isVertical ? img.height : img.width;
      const srcH = isVertical ? img.width : img.height;

      const targetW = width;
      const targetH = Math.min(height * 0.68, (targetW / srcW) * srcH);

      groundLayer.width = Math.max(1, Math.round(targetW));
      groundLayer.height = Math.max(1, Math.round(targetH));
      groundCtx.clearRect(0, 0, groundLayer.width, groundLayer.height);

      groundCtx.save();
      groundCtx.filter = `blur(${Math.round(4 * dpr)}px)`;
      groundCtx.globalAlpha = 0.65;
      if (isVertical) {
        groundCtx.translate(groundLayer.width / 2, groundLayer.height / 2);
        groundCtx.rotate(Math.PI / 2);
        groundCtx.drawImage(
          img,
          -groundLayer.height / 2,
          -groundLayer.width / 2,
          groundLayer.height,
          groundLayer.width
        );
      } else {
        groundCtx.drawImage(img, 0, 0, groundLayer.width, groundLayer.height);
      }
      groundCtx.restore();

      groundCtx.save();
      groundCtx.filter = `blur(${Math.round(0.8 * dpr)}px)`;
      groundCtx.globalAlpha = 0.95;
      if (isVertical) {
        groundCtx.translate(groundLayer.width / 2, groundLayer.height / 2);
        groundCtx.rotate(Math.PI / 2);
        groundCtx.drawImage(
          img,
          -groundLayer.height / 2,
          -groundLayer.width / 2,
          groundLayer.height,
          groundLayer.width
        );
      } else {
        groundCtx.drawImage(img, 0, 0, groundLayer.width, groundLayer.height);
      }
      groundCtx.restore();

      groundCtx.globalCompositeOperation = "destination-in";
      const alphaMask = groundCtx.createLinearGradient(0, 0, 0, groundLayer.height);
      alphaMask.addColorStop(0.0, "rgba(0, 0, 0, 0)");
      alphaMask.addColorStop(0.26, "rgba(0, 0, 0, 0.7)");
      alphaMask.addColorStop(0.52, "rgba(0, 0, 0, 1)");
      alphaMask.addColorStop(1.0, "rgba(0, 0, 0, 1)");
      groundCtx.fillStyle = alphaMask;
      groundCtx.fillRect(0, 0, groundLayer.width, groundLayer.height);
      groundCtx.globalCompositeOperation = "source-over";

      groundReady = true;
    };

    // Card spotlight background image layer (feathered & monochrome-matched)
    const cardLayer = document.createElement("canvas");
    const cardCtx = cardLayer.getContext("2d")!;
    let cardReady = false;

    const prepareCardImage = (img: HTMLImageElement) => {
      cardLayer.width = Math.max(1, Math.round(width));
      cardLayer.height = Math.max(1, Math.round(height));
      cardCtx.clearRect(0, 0, cardLayer.width, cardLayer.height);

      // Cover-fit image cleanly inside the expanding card
      const scale = Math.max(cardLayer.width / img.width, cardLayer.height / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (cardLayer.width - drawW) * 0.5;
      const offsetY = (cardLayer.height - drawH) * 0.35;

      cardCtx.save();
      cardCtx.filter = "grayscale(100%) contrast(1.15)";
      cardCtx.drawImage(img, offsetX, offsetY, drawW, drawH);
      cardCtx.restore();

      // Radial vignette mask so edges dissolve cleanly into #060606
      cardCtx.globalCompositeOperation = "destination-in";
      const radialMask = cardCtx.createRadialGradient(
        cardLayer.width * 0.62,
        cardLayer.height * 0.44,
        cardLayer.width * 0.08,
        cardLayer.width * 0.55,
        cardLayer.height * 0.48,
        Math.max(cardLayer.width, cardLayer.height) * 0.68
      );
      radialMask.addColorStop(0.0, "rgba(0, 0, 0, 0.95)");
      radialMask.addColorStop(0.58, "rgba(0, 0, 0, 0.58)");
      radialMask.addColorStop(1.0, "rgba(0, 0, 0, 0)");
      cardCtx.fillStyle = radialMask;
      cardCtx.fillRect(0, 0, cardLayer.width, cardLayer.height);
      cardCtx.globalCompositeOperation = "source-over";

      cardReady = true;
    };

    let loadedImg: HTMLImageElement | null = null;
    if (mode === "about") {
      const img = new Image();
      img.src = "/images/about-ground.png";
      img.onload = () => {
        loadedImg = img;
        prepareGroundImage(img);
      };
    } else if (mode === "spotlight") {
      const cardImg = new Image();
      cardImg.src = "/images/about-card.png";
      cardImg.onload = () => {
        loadedImg = cardImg;
        prepareCardImage(cardImg);
      };
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth * dpr;
      height = canvas.height = canvas.offsetHeight * dpr;
      if (loadedImg) {
        if (mode === "about") prepareGroundImage(loadedImg);
        else prepareCardImage(loadedImg);
      }
    };

    window.addEventListener("resize", handleResize);

    // Organic wavy top boundary so waves extend slightly ABOVE the #070707 background layer
    const getTopWaveCeiling = (nx: number, time: number) => {
      return (
        0.045 +
        0.025 * Math.sin(nx * 11.0 + time * 1.4) +
        0.016 * Math.cos(nx * 23.0 - time * 0.9) +
        0.011 * Math.sin(nx * 37.0 + time * 1.8)
      );
    };

    const flowCount = mode === "about" ? 9500 : 1200;
    interface InkParticle {
      nx: number;
      ny: number;
      prevNx: number;
      prevNy: number;
      speed: number;
      size: number;
      alpha: number;
      life: number;
      maxLife: number;
      isDarkInk: boolean;
      shade: number;
    }

    const resetParticle = (p: InkParticle, time = 0) => {
      p.nx = Math.random();
      const topCeiling = mode === "about" ? getTopWaveCeiling(p.nx, time) : 0;
      p.ny = topCeiling + Math.pow(Math.random(), 0.9) * (0.85 - topCeiling);
      p.prevNx = p.nx;
      p.prevNy = p.ny;
      p.speed = 0.00005 + Math.random() * 0.00022;
      p.size = (1.0 + Math.random() * 2.5) * dpr;
      p.alpha = 0.18 + Math.random() * 0.58;
      p.life = Math.random() * 240;
      p.maxLife = 450 + Math.random() * 350;
      p.isDarkInk = Math.random() < 0.26;
      p.shade = p.isDarkInk
        ? 12 + Math.floor(Math.random() * 25)
        : 180 + Math.floor(Math.random() * 75);
    };

    const inkParticles: InkParticle[] = Array.from({ length: flowCount }, () => {
      const p = {} as InkParticle;
      resetParticle(p, 0);
      return p;
    });

    const starDust = Array.from({ length: mode === "about" ? 1100 : 520 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.8,
      size: (0.5 + Math.random() * 1.4) * dpr,
      alpha: 0.18 + Math.random() * 0.65,
      twinkle: Math.random() * Math.PI * 2,
    }));

    const vortices = [
      { rx: 0.16, ry: 0.25, strength: 1.45, radius: 0.22, dir: 1 },
      { rx: 0.50, ry: 0.30, strength: 1.65, radius: 0.26, dir: -1 },
      { rx: 0.84, ry: 0.24, strength: 1.75, radius: 0.24, dir: 1 },
      { rx: 0.68, ry: 0.50, strength: 1.25, radius: 0.20, dir: -1 },
    ];

    const getInkWaveAngle = (nx: number, ny: number, time: number) => {
      const warpX =
        nx * 4.0 +
        0.5 * Math.sin(ny * 6.0 + time * 0.5) +
        0.25 * Math.cos(nx * 7.5 - time * 0.35);
      const warpY =
        ny * 4.8 +
        0.5 * Math.cos(nx * 5.2 - time * 0.45) +
        0.22 * Math.sin(ny * 8.5 + time * 0.4);

      const wave1 = Math.sin(warpX + warpY * 1.3 + time * 0.3);
      const wave2 = Math.cos(warpX * 1.6 - warpY * 1.1 - time * 0.22);

      let vx = 1.15 + 0.52 * wave2;
      let vy = 0.72 * wave1;

      for (let i = 0; i < vortices.length; i++) {
        const v = vortices[i];
        const dx = nx - v.rx;
        const dy = (ny - v.ry) * 0.85;
        const dist = Math.hypot(dx, dy);
        if (dist < v.radius && dist > 0.001) {
          const falloff = Math.pow(1 - dist / v.radius, 1.6) * v.strength;
          vx += (-dy / dist) * v.dir * falloff * 2.1;
          vy += (dx / dist) * v.dir * falloff * 2.1;
        }
      }

      return Math.atan2(vy, vx);
    };

    let t = 0;
    const render = () => {
      t += 0.0015;

      if (mode === "about") {
        // Transparent trail fade so the canvas itself never draws a hard rectangular box edge
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "rgba(0, 0, 0, 0.09)";
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = "source-over";

        // Luminous horizon mist glow behind castle & mountains
        const horizonGlow = ctx.createRadialGradient(
          width * 0.48,
          height * 0.66,
          10,
          width * 0.48,
          height * 0.66,
          Math.min(width * 0.55, height * 0.44)
        );
        horizonGlow.addColorStop(0, "rgba(235, 235, 235, 0.045)");
        horizonGlow.addColorStop(0.55, "rgba(180, 180, 180, 0.015)");
        horizonGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = horizonGlow;
        ctx.fillRect(0, 0, width, height);

        // Cosmic star dust (kept below the wavy top boundary)
        for (let i = 0; i < starDust.length; i++) {
          const d = starDust[i];
          const topCeiling = getTopWaveCeiling(d.x, t);
          if (d.y < topCeiling) continue;
          const topFade = Math.min(1, (d.y - topCeiling) / 0.06);
          const flicker = 0.55 + 0.45 * Math.sin(t * 2.4 + d.twinkle);
          ctx.fillStyle = `rgba(240, 240, 240, ${d.alpha * flicker * topFade * 0.42})`;
          ctx.beginPath();
          ctx.arc(d.x * width, d.y * height, d.size, 0, Math.PI * 2);
          ctx.fill();
        }

        // Flowing sky particle waves
        ctx.lineCap = "round";
        for (let i = 0; i < inkParticles.length; i++) {
          const p = inkParticles[i];
          p.life += 1;
          const topCeiling = getTopWaveCeiling(p.nx, t);

          if (
            p.life > p.maxLife ||
            p.nx < -0.03 ||
            p.nx > 1.03 ||
            p.ny < topCeiling - 0.01 ||
            p.ny > 0.88
          ) {
            resetParticle(p, t);
            continue;
          }

          const angle = getInkWaveAngle(p.nx, p.ny, t);
          p.prevNx = p.nx;
          p.prevNy = p.ny;

          p.nx += Math.cos(angle) * p.speed;
          p.ny += Math.sin(angle) * p.speed * 0.92;

          const lifeFade = Math.sin((p.life / p.maxLife) * Math.PI);
          const topWaveFade = Math.min(1, Math.max(0, (p.ny - topCeiling) / 0.065));
          const bottomFade = p.ny > 0.7 ? Math.max(0, 1 - (p.ny - 0.7) / 0.18) : 1;
          const finalAlpha =
            p.alpha * lifeFade * topWaveFade * bottomFade * (p.isDarkInk ? 0.8 : 0.68);

          ctx.strokeStyle = `rgba(${p.shade}, ${p.shade}, ${p.shade}, ${finalAlpha})`;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.prevNx * width, p.prevNy * height);
          ctx.lineTo(p.nx * width, p.ny * height);
          ctx.stroke();
        }

        // Draw edge-blurred & top-feathered ground image anchored cleanly to bottom
        if (groundReady) {
          const drawY = height - groundLayer.height;
          ctx.drawImage(groundLayer, 0, drawY);

          const fogGrad = ctx.createLinearGradient(
            0,
            drawY - height * 0.04,
            0,
            drawY + groundLayer.height * 0.48
          );
          fogGrad.addColorStop(0, "rgba(18, 18, 18, 0)");
          fogGrad.addColorStop(0.45, "rgba(210, 210, 210, 0.06)");
          fogGrad.addColorStop(1, "rgba(7, 7, 7, 0)");
          ctx.fillStyle = fogGrad;
          ctx.fillRect(0, drawY - height * 0.04, width, groundLayer.height * 0.52);
        } else {
          ctx.save();
          const ridgeGrad = ctx.createLinearGradient(0, height * 0.66, 0, height);
          ridgeGrad.addColorStop(0, "rgba(35, 35, 35, 0.85)");
          ridgeGrad.addColorStop(0.35, "rgba(12, 12, 12, 0.96)");
          ridgeGrad.addColorStop(1, "#050505");

          ctx.fillStyle = ridgeGrad;
          ctx.beginPath();
          ctx.moveTo(0, height);
          ctx.lineTo(0, height * 0.74);
          ctx.quadraticCurveTo(width * 0.14, height * 0.67, width * 0.28, height * 0.76);
          ctx.quadraticCurveTo(width * 0.48, height * 0.81, width * 0.68, height * 0.73);
          ctx.quadraticCurveTo(width * 0.86, height * 0.66, width, height * 0.74);
          ctx.lineTo(width, height);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else {
        // Clean dark canvas + feathered about-card.png + floating dust particles
        ctx.fillStyle = "#060606";
        ctx.fillRect(0, 0, width, height);

        // 1. Draw the feathered monochrome image cleanly inside the card
        if (cardReady) {
          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.drawImage(cardLayer, 0, 0);
          ctx.restore();

          // Subtle bottom-left vignette so white headline & description stay 100% crisp & readable
          const textReadabilityGrad = ctx.createLinearGradient(0, height * 0.35, 0, height);
          textReadabilityGrad.addColorStop(0, "rgba(6, 6, 6, 0)");
          textReadabilityGrad.addColorStop(0.65, "rgba(6, 6, 6, 0.65)");
          textReadabilityGrad.addColorStop(1, "rgba(6, 6, 6, 0.88)");
          ctx.fillStyle = textReadabilityGrad;
          ctx.fillRect(0, 0, width, height);
        }

        // 2. Floating dust particles
        ctx.save();
        for (let i = 0; i < starDust.length; i++) {
          const d = starDust[i];
          const px = (((d.x + t * 0.04 * ((i % 3) - 1)) % 1) + 1) % 1;
          const py = (((d.y - t * 0.05 * (0.35 + (i % 5) * 0.14)) % 1) + 1) % 1;
          const alpha = 0.16 + 0.55 * (0.5 + 0.5 * Math.sin(t * 6.0 + d.twinkle));
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px * width, py * height, d.size * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [mode, scrollProgress]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

const SPECIALIZATIONS = [
  {
    index: "01",
    badge: "CORE DISCIPLINE • 2023 — PRESENT",
    bgGhostTop: "FULL STACK",
    bgGhostBottom: "WEB DEV",
    title: "FULL STACK\nDEVELOPER",
    summary:
      "Architecting end-to-end scalable web platforms and distributed microservices — combining high-craft interactive frontends with resilient Spring Boot, Node.js, and cloud database backends.",
    metrics: [
      { label: "ARCHITECTURE", value: "Microservices & REST APIs" },
      { label: "STACK", value: "React · Next.js · Spring Boot" },
      { label: "DATABASES", value: "MongoDB · MySQL · Supabase" },
    ],
    tags: ["FULL-STACK", "SYSTEM DESIGN"],
  },
  {
    index: "02",
    badge: "CROSS-PLATFORM & NATIVE",
    bgGhostTop: "MOBILE APP",
    bgGhostBottom: "ENGINEER",
    title: "MOBILE\nDEVELOPER",
    summary:
      "Building responsive, fluid mobile applications for Android and cross-platform ecosystems with clean state architecture, native device integrations, and offline-first performance.",
    metrics: [
      { label: "PLATFORMS", value: "Android Native & Cross-Platform" },
      { label: "STACK", value: "Kotlin · Flutter · React Native" },
      { label: "FOCUS", value: "Smooth 60fps UI & API Sync" },
    ],
    tags: ["MOBILE DEV", "KOTLIN & FLUTTER"],
  },
  {
    index: "03",
    badge: "INTERACTIVE & AI SYSTEMS",
    bgGhostTop: "CREATIVE",
    bgGhostBottom: "TECHNOLOGIST",
    title: "CREATIVE\nTECHNOLOGIST",
    summary:
      "Bridging engineering precision with interactive 3D WebGL visuals, motion-driven interfaces, and intelligent AI-assisted workflows that turn ordinary products into memorable digital experiences.",
    metrics: [
      { label: "EXPERIENCE", value: "Interactive 3D & Motion UI" },
      { label: "TOOLS", value: "Three.js · Framer · Copilot Studio" },
      { label: "APPROACH", value: "Design-to-Code Craft" },
    ],
    tags: ["3D WEBGL", "AI & UI ENGINEERING"],
  },
];

export default function AboutAndSpecializations() {
  const aboutContainerRef = useRef<HTMLDivElement>(null);
  const specContainerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: aboutProgress } = useScroll({
    target: aboutContainerRef,
    offset: ["start start", "end end"],
  });

  const aboutWordX = useTransform(aboutProgress, [0.04, 0.52], ["0vw", "-38vw"]);
  const aboutWordY = useTransform(aboutProgress, [0.04, 0.52], ["-6.2vh", "0vh"]);

  const meWordX = useTransform(aboutProgress, [0.04, 0.52], ["0vw", "38vw"]);
  const meWordY = useTransform(aboutProgress, [0.04, 0.52], ["6.8vh", "0vh"]);

  const sideWordsOpacity = useTransform(aboutProgress, [0.35, 0.58], [1, 0]);

  const frameWidth = useTransform(aboutProgress, [0.06, 0.62], ["22vw", "94vw"]);
  const frameHeight = useTransform(aboutProgress, [0.06, 0.62], ["42vh", "86vh"]);
  const frameRadius = useTransform(aboutProgress, [0.06, 0.62], [20, 14]);

  const introTextOpacity = useTransform(aboutProgress, [0.52, 0.72], [0, 1]);
  const introTextY = useTransform(aboutProgress, [0.52, 0.72], [28, 0]);

  const { scrollYProgress: specProgress } = useScroll({
    target: specContainerRef,
    offset: ["start start", "end end"],
  });

  const horizontalX = useTransform(specProgress, [0.05, 0.95], ["0vw", "-200vw"]);
  const ghostParallaxX = useTransform(specProgress, [0, 1], ["12vw", "-38vw"]);

  return (
    <div className="relative z-10 -mt-32 w-full bg-transparent text-white">
      {/* =========================================================
          SECTION A: ABOUT ME OVERLAPPING CARD + EXPANDING INTRO STAGE
      ========================================================= */}
      <section ref={aboutContainerRef} className="relative h-[260vh] w-full bg-transparent">
        <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center bg-transparent">
          {/* Solid #070707 About background that softly blurs/fades in from Hero's #000000 */}
          <div
            className="pointer-events-none absolute inset-0 bg-[#070707]"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.25) 18%, rgba(0,0,0,0.75) 34%, black 48%, black 100%)",
              maskImage:
                "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.25) 18%, rgba(0,0,0,0.75) 34%, black 48%, black 100%)",
            }}
          />

          {/* Sumi-e Ink Wave Particles + Edge-Blended Bottom Ground Image */}
          <div
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.25) 14%, rgba(0,0,0,0.8) 28%, black 42%, black 100%)",
              maskImage:
                "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.25) 14%, rgba(0,0,0,0.8) 28%, black 42%, black 100%)",
            }}
          >
            <ParticleSwirlAndSpotlightCanvas scrollProgress={0} mode="about" />
          </div>

          {/* Stacked "ABOUT" (top) & "ME" (bottom) overlapping the center card */}
          <motion.div
            style={{ x: aboutWordX, y: aboutWordY, opacity: sideWordsOpacity }}
            className="pointer-events-none absolute z-20 flex items-center justify-center select-none"
          >
            <span
              style={{
                fontFamily: "var(--font-anton), sans-serif",
                fontSize: "clamp(3.8rem, 8.2vw, 9.8rem)",
              }}
              className="uppercase leading-none tracking-[0.03em] text-white drop-shadow-[0_10px_28px_rgba(0,0,0,0.9)]"
            >
              ABOUT
            </span>
          </motion.div>

          <motion.div
            style={{ x: meWordX, y: meWordY, opacity: sideWordsOpacity }}
            className="pointer-events-none absolute z-20 flex items-center justify-center select-none"
          >
            <span
              style={{
                fontFamily: "var(--font-anton), sans-serif",
                fontSize: "clamp(3.8rem, 8.2vw, 9.8rem)",
              }}
              className="uppercase leading-none tracking-[0.03em] text-white/90 drop-shadow-[0_10px_28px_rgba(0,0,0,0.9)]"
            >
              ME
            </span>
          </motion.div>

          {/* Center Expanding Visual Stage with Intro */}
          <motion.div
            style={{
              width: frameWidth,
              height: frameHeight,
              borderRadius: frameRadius,
            }}
            className="relative z-10 min-w-[240px] min-h-[260px] max-w-[1640px] border border-white/25 bg-[#080808] shadow-[0_30px_90px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col justify-between p-6 sm:p-10 md:p-14"
          >
            <ParticleSwirlAndSpotlightCanvas scrollProgress={0} mode="spotlight" />

            <motion.div
              style={{ opacity: introTextOpacity }}
              className="relative z-10 flex items-center justify-between gap-4 border-b border-white/15 pb-4"
            >
              <p className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-[0.26em] text-white/90">
                TURNING VISIONARY IDEAS INTO FAST, DISTINCTIVE DIGITAL EXPERIENCES
              </p>
            </motion.div>

            <motion.div
              style={{ opacity: introTextOpacity, y: introTextY }}
              className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 pt-6"
            >
              <div className="max-w-2xl">
                <p className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.28em] text-neutral-300 mb-2.5">
                  ● INTRODUCTION &amp; CRAFT
                </p>
                <h2
                  style={{
                    fontFamily: "var(--font-anton), sans-serif",
                    fontSize: "clamp(1.6rem, 3.3vw, 3.4rem)",
                  }}
                  className="uppercase leading-[1.08] tracking-[0.02em] text-white mb-3"
                >
                  I&apos;M DULASH ANJANA - BUILDING BOLD WEB, MOBILE &amp; INTERACTIVE PRODUCTS.
                </h2>
                <p className="text-xs sm:text-sm md:text-base text-neutral-300 leading-relaxed">
                  I combine backend architecture, modern web stacks, and native &amp; cross-platform
                  mobile development to turn complex workflows and bold ideas into fast, intuitive
                  software.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <a
                  href="#specializations-track"
                  className="px-5 py-2.5 rounded-full bg-white text-black text-[11px] font-mono font-bold uppercase tracking-[0.22em] hover:bg-neutral-200 transition"
                >
                  Specializations ↓
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          SECTION B: RIGHT-TO-LEFT SCROLLING SPECIALIZATIONS (3 SLIDES)
      ========================================================= */}
      <section
        id="specializations-track"
        ref={specContainerRef}
        className="relative h-[320vh] w-full border-t border-white/15 bg-[#070707]"
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between py-8 sm:py-10">
          <div className="relative z-20 w-full max-w-[1680px] mx-auto px-6 sm:px-12 flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.28em] text-neutral-400">
              ● WHERE MY FOCUS LIES — SCROLL TO EXPLORE
            </span>
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.24em] text-white/70">
              01 / 03 DISCIPLINES
            </span>
          </div>

          {/* Background Scrolling Words + Glossy Varnish Glaze Over Them */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none">
            <motion.div
              style={{ x: ghostParallaxX, color: GHOST_TEXT_COLOR }}
              className="flex flex-col justify-center whitespace-nowrap"
            >
              <div
                style={{
                  fontFamily: "var(--font-anton), sans-serif",
                  fontSize: "clamp(6rem, 18vw, 17rem)",
                }}
                className="uppercase leading-[0.9] tracking-tight"
              >
                FULL STACK • MOBILE DEV • CREATIVE TECH
              </div>
              <div
                style={{
                  fontFamily: "var(--font-anton), sans-serif",
                  fontSize: "clamp(6rem, 18vw, 17rem)",
                }}
                className="uppercase leading-[0.9] tracking-tight pl-24"
              >
                ARCHITECTURE • ENGINEERING • INTERACTION
              </div>
            </motion.div>

            {/* Varnish / Gloss Glaze Sheen Layer over the scrolling text */}
            <div
              style={{
                background:
                  "linear-gradient(125deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 34%, rgba(0,0,0,0.22) 62%, rgba(255,255,255,0.09) 100%)",
              }}
              className="absolute inset-0 backdrop-blur-[0.6px]"
            />
          </div>

          <motion.div
            style={{ x: horizontalX }}
            className="relative z-10 flex w-[300vw] h-[72vh] items-center"
          >
            {SPECIALIZATIONS.map((item) => (
              <div
                key={item.index}
                className="w-screen h-full flex items-center justify-center px-6 sm:px-14 md:px-20"
              >
                <div className="w-full max-w-5xl border border-white/15 bg-black/65 backdrop-blur-md rounded-3xl p-7 sm:p-12 md:p-14 shadow-[0_25px_80px_rgba(0,0,0,0.85)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.26em] text-neutral-400">
                      {item.badge}
                    </span>
                    <span className="text-xs font-mono uppercase tracking-[0.25em] text-white/60">
                      [{item.index} / 03]
                    </span>
                  </div>

                  <h3
                    style={{
                      fontFamily: "var(--font-anton), sans-serif",
                      fontSize: "clamp(2.5rem, 6.2vw, 5.8rem)",
                    }}
                    className="whitespace-pre-line uppercase leading-[0.98] tracking-[0.02em] text-white mb-5"
                  >
                    {item.title}
                  </h3>

                  <p className="max-w-2xl text-xs sm:text-sm md:text-base text-neutral-300 leading-relaxed mb-8">
                    {item.summary}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-white/15 pt-6">
                    {item.metrics.map((m) => (
                      <div key={m.label}>
                        <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-neutral-500 mb-1">
                          {m.label}
                        </p>
                        <p className="text-xs sm:text-sm font-semibold text-white">{m.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </motion.div>

          <div className="relative z-20 w-full max-w-[1680px] mx-auto px-6 sm:px-12 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.24em] text-neutral-400">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded border border-white/20 text-white">
                ENGINEERING
              </span>
              <span className="px-2.5 py-1 rounded border border-white/15">PORTFOLIO 2026</span>
            </div>
            <span>KEEP SCROLLING TO CARDS ↓</span>
          </div>
        </div>
      </section>
      <CurvedProjectsShowcase />
    </div>
  );
}