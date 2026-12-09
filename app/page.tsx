"use client";

import React, { useRef, useMemo, useState, useEffect, useCallback } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { motion, AnimatePresence } from "framer-motion";
import { Alex_Brush, Anton } from "next/font/google";
import AboutFaceModal from "@/components/ui/AboutFaceModal";
import AboutAndSpecializations from "@/components/ui/AboutAndSpecializations";
import CurvedProjectsShowcase from "@/components/ui/CurvedProjectsShowcase";

const alexBrush = Alex_Brush({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-alex-brush",
});

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-anton",
});

function createMonoGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.3, "rgba(235, 235, 235, 0.85)");
  gradient.addColorStop(0.65, "rgba(160, 160, 160, 0.28)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  return new THREE.CanvasTexture(canvas);
}

function createSharpMonoTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.5, "rgba(245, 245, 245, 0.92)");
  gradient.addColorStop(0.8, "rgba(180, 180, 180, 0.3)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);

  return new THREE.CanvasTexture(canvas);
}

const TWISTED_BOX_LENGTH = 8.4;
const TWISTED_BOX_SIZE = 1.06;
const TWISTED_BOX_TOTAL_TWIST = 1.45;
const TWISTED_BOX_INITIAL_TILT = 0.45;
const TWISTED_BOX_POS_Y = -0.78;
const TWISTED_BOX_POS_Z = 0.45;
const TWISTED_BOX_SCALE = 0.56;
const PORTRAIT_POS_Y = 0.08;
const PORTRAIT_POS_Z = -0.35;

interface TextWorldBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// Convert DOM plain text bounding rect into exact 3D world space (z = 0 plane, camera z = 6.2, fov = 36)
function rectToWorldBox(rect: DOMRect, cameraZ = 6.2, fovDeg = 36): TextWorldBox {
  const vw = Math.max(window.innerWidth, 1);
  const vh = Math.max(window.innerHeight, 1);
  const aspect = vw / vh;

  const halfH = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5)) * cameraZ;
  const halfW = halfH * aspect;

  const toWorldX = (px: number) => (px / vw) * (halfW * 2) - halfW;
  const toWorldY = (py: number) => halfH - (py / vh) * (halfH * 2);

  return {
    left: toWorldX(rect.left),
    right: toWorldX(rect.right),
    top: toWorldY(rect.top),
    bottom: toWorldY(rect.bottom),
  };
}

// Sample 3D world coordinates strictly from exact DOM plain text box so particles align 100%
function samplePlainTextWorldParticles(
  lines: string[],
  box: TextWorldBox | null,
  align: "left" | "right",
  fontSizePx: number,
  lineHeightPx: number,
  count: number
): Float32Array {
  const out = new Float32Array(count * 3);
  if (!box || count <= 0) return out;

  const worldW = Math.max(0.2, box.right - box.left);
  const worldH = Math.max(0.2, box.top - box.bottom);

  const pxW = Math.max(64, Math.round(worldW * 160));
  const pxH = Math.max(64, Math.round(worldH * 160));

  const canvas = document.createElement("canvas");
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, pxW, pxH);

  const scaleToCanvas = pxH / Math.max(lines.length * lineHeightPx, 1);
  const drawFontSize = Math.max(12, fontSizePx * scaleToCanvas);
  const drawLineHeight = Math.max(12, lineHeightPx * scaleToCanvas);

  ctx.font = `400 ${drawFontSize}px "Anton", Impact, Arial, sans-serif`;
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "top";
  ctx.textAlign = align === "right" ? "right" : "left";

  const anchorX = align === "right" ? pxW - 2 : 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line.toUpperCase(), anchorX, idx * drawLineHeight);
  });

  const data = ctx.getImageData(0, 0, pxW, pxH).data;
  const pixels: { x: number; y: number }[] = [];

  for (let y = 0; y < pxH; y += 2) {
    for (let x = 0; x < pxW; x += 2) {
      if (data[(y * pxW + x) * 4 + 3] > 120) {
        pixels.push({ x, y });
      }
    }
  }

  if (pixels.length === 0) return out;

  for (let i = 0; i < count; i++) {
    const p = pixels[i % pixels.length];
    const nx = p.x / pxW;
    const ny = p.y / pxH;

    out[i * 3] = box.left + nx * worldW + (Math.random() - 0.5) * 0.008;
    out[i * 3 + 1] = box.top - ny * worldH + (Math.random() - 0.5) * 0.008;
    out[i * 3 + 2] = 0.05 + (Math.random() - 0.5) * 0.04;
  }

  return out;
}

function AmbientInteractiveParticles({
  mouseRef,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number; active: boolean }>;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const { viewport } = useThree();
  const count = 3000;
  const glowTexture = useMemo(() => createMonoGlowTexture(), []);

  useEffect(() => {
    return () => {
      glowTexture.dispose();
    };
  }, [glowTexture]);

  const { basePos, currentPos, velocities, seeds, colors } = useMemo(() => {
    const base = new Float32Array(count * 3);
    const curr = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const sds = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);

    const colorPureWhite = new THREE.Color("#FFFFFF");
    const colorSoftWhite = new THREE.Color("#E5E5E5");
    const colorSilver = new THREE.Color("#9A9A9A");

    const spreadW = Math.max(viewport.width * 1.4, 14);
    const spreadH = Math.max(viewport.height * 1.4, 10);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * spreadW;
      const y = (Math.random() - 0.5) * spreadH;
      const z = (Math.random() - 0.5) * 3.5;

      base[i * 3] = x;
      base[i * 3 + 1] = y;
      base[i * 3 + 2] = z;

      curr[i * 3] = x;
      curr[i * 3 + 1] = y;
      curr[i * 3 + 2] = z;

      sds[i * 3] = Math.random() * Math.PI * 2;
      sds[i * 3 + 1] = 0.25 + Math.random() * 0.55;
      sds[i * 3 + 2] = 0.16 + Math.random() * 0.36;

      const mix = Math.random();
      const c = mix > 0.8 ? colorPureWhite : colorSilver.clone().lerp(colorSoftWhite, Math.random());
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }

    return {
      basePos: base,
      currentPos: curr,
      velocities: vel,
      seeds: sds,
      colors: cols,
    };
  }, [viewport.width, viewport.height]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(currentPos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [currentPos, colors]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;

    const elapsed = clock.getElapsedTime();
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    const cursorX = (mouseRef.current.x * viewport.width) / 2;
    const cursorY = (mouseRef.current.y * viewport.height) / 2;
    const isMouseActive = mouseRef.current.active;

    const repelRadius = 1.3;
    const pushStrength = 0.045;
    const springReturn = 0.025;
    const damping = 0.88;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      const phase = seeds[ix];
      const speed = seeds[iy];
      const amp = seeds[iz];

      const targetX = basePos[ix] + Math.sin(elapsed * speed + phase) * amp;
      const targetY = basePos[iy] + Math.cos(elapsed * speed * 0.85 + phase) * amp;
      const targetZ = basePos[iz] + Math.sin(elapsed * speed * 0.6 + phase) * (amp * 0.5);

      let x = arr[ix];
      let y = arr[iy];
      let z = arr[iz];

      if (isMouseActive) {
        const dx = x - cursorX;
        const dy = y - cursorY;
        const dist = Math.hypot(dx, dy);

        if (dist < repelRadius && dist > 0.001) {
          const force = Math.pow((repelRadius - dist) / repelRadius, 2) * pushStrength;
          velocities[ix] += (dx / dist) * force;
          velocities[iy] += (dy / dist) * force;
          velocities[iz] += force * 0.45;
        }
      }

      velocities[ix] += (targetX - x) * springReturn;
      velocities[iy] += (targetY - y) * springReturn;
      velocities[iz] += (targetZ - z) * springReturn;

      velocities[ix] *= damping;
      velocities[iy] *= damping;
      velocities[iz] *= damping;

      arr[ix] = x + velocities[ix];
      arr[iy] = y + velocities[iy];
      arr[iz] = z + velocities[iz];
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.04}
        map={glowTexture}
        vertexColors
        transparent
        opacity={0.72}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function samplePortraitParticles(
  img: HTMLImageElement,
  count: number,
  options?: {
    contrast?: number;
    brightnessThreshold?: number;
    bottomFadeStart?: number;
    edgeFeather?: number;
  }
) {
  const contrast = options?.contrast ?? 1.35;
  const brightnessThreshold = options?.brightnessThreshold ?? 0.04;
  const bottomFadeStart = options?.bottomFadeStart ?? 0.74;
  const edgeFeather = options?.edgeFeather ?? 0.06;

  const sampleW = 640;
  const aspect = img.naturalHeight / Math.max(img.naturalWidth, 1);
  const sampleH = Math.max(1, Math.round(sampleW * aspect));

  const canvas = document.createElement("canvas");
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, sampleW, sampleH);
  ctx.drawImage(img, 0, 0, sampleW, sampleH);

  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

  interface Candidate {
    x: number;
    y: number;
    weight: number;
    lum: number;
  }

  const candidates: Candidate[] = [];

  for (let y = 0; y < sampleH; y += 1) {
    const ny = y / Math.max(sampleH - 1, 1);

    let bottomFactor = 1;
    if (ny > bottomFadeStart) {
      const t = Math.min((ny - bottomFadeStart) / (1 - bottomFadeStart), 1);
      bottomFactor = 1 - t * t * (3 - 2 * t);
    }

    const topFactor = Math.min(y / Math.max(sampleH * edgeFeather, 1), 1);

    for (let x = 0; x < sampleW; x += 1) {
      const distLeft = x;
      const distRight = sampleW - 1 - x;
      const sideFactor = Math.min(
        Math.min(distLeft, distRight) / Math.max(sampleW * edgeFeather, 1),
        1
      );
      const cellFeather = Math.min(topFactor, bottomFactor, sideFactor);
      if (cellFeather <= 0.02) continue;

      const idx = (y * sampleW + x) * 4;
      const r = data[idx] / 255;
      const g = data[idx + 1] / 255;
      const b = data[idx + 2] / 255;

      let lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      lum = (lum - 0.5) * contrast + 0.5;
      lum = Math.max(0, Math.min(1, lum));

      const effective = lum * cellFeather;
      if (effective > brightnessThreshold) {
        candidates.push({
          x,
          y,
          weight: Math.pow(effective, 0.88),
          lum: effective,
        });
      }
    }
  }

  const targets = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const colorShadow = new THREE.Color("#8E8E8E");
  const colorMid = new THREE.Color("#DFDFDF");
  const colorHighlight = new THREE.Color("#FFFFFF");

  const worldHeight = 3.15;
  const worldWidth = worldHeight / Math.max(aspect, 0.5);

  if (candidates.length === 0) {
    return { targets, colors };
  }

  const cdf = new Float32Array(candidates.length);
  let totalWeight = 0;
  for (let i = 0; i < candidates.length; i++) {
    totalWeight += candidates[i].weight;
    cdf[i] = totalWeight;
  }

  for (let i = 0; i < count; i++) {
    const rVal = Math.random() * totalWeight;
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < rVal) lo = mid + 1;
      else hi = mid;
    }

    const chosen = candidates[lo];
    const jitterX = (Math.random() - 0.5) * 0.0022;
    const jitterY = (Math.random() - 0.5) * 0.0022;

    targets[i * 3] = (chosen.x / sampleW - 0.5) * worldWidth + jitterX;
    targets[i * 3 + 1] = (0.5 - chosen.y / sampleH) * worldHeight + jitterY;
    targets[i * 3 + 2] = (chosen.lum - 0.5) * 0.16 + (Math.random() - 0.5) * 0.02;

    let c: THREE.Color;
    if (chosen.lum > 0.52) {
      c = colorMid.clone().lerp(colorHighlight, Math.min((chosen.lum - 0.52) / 0.48, 1));
    } else {
      c = colorShadow.clone().lerp(colorMid, Math.max((chosen.lum - brightnessThreshold) / 0.48, 0));
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  return { targets, colors };
}

function ParticlePortrait({
  sampledData,
  scrollProgressRef,
  mouseRef,
}: {
  sampledData: { targets: Float32Array; colors: Float32Array } | null;
  scrollProgressRef: React.MutableRefObject<number>;
  mouseRef: React.MutableRefObject<{ x: number; y: number; active: boolean }>;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const prevCursorRef = useRef<{ x: number; y: number; initialized: boolean }>({
    x: 0,
    y: 0,
    initialized: false,
  });
  const { viewport } = useThree();

  const count = sampledData ? Math.floor(sampledData.targets.length / 3) : 80000;
  const particleTexture = useMemo(() => createSharpMonoTexture(), []);

  useEffect(() => {
    return () => {
      particleTexture.dispose();
    };
  }, [particleTexture]);

  const { velocities, seeds, geometry } = useMemo(() => {
    const vel = new Float32Array(count * 3);
    const sds = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      sds[i * 3] = Math.random() * Math.PI * 2;
      sds[i * 3 + 1] = 1.1 + Math.random() * 1.4;
      sds[i * 3 + 2] = 0.0012 + Math.random() * 0.0018;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3), 3));

    return { velocities: vel, seeds: sds, geometry: geo };
  }, [count]);

  useEffect(() => {
    if (!sampledData) return;
    const posAttr = geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = geometry.attributes.color as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    const colArr = colAttr.array as Float32Array;

    const len = Math.min(posArr.length, sampledData.targets.length);
    posArr.set(sampledData.targets.subarray(0, len));
    colArr.set(sampledData.colors.subarray(0, len));

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }, [sampledData, geometry]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock, pointer }) => {
    if (!pointsRef.current || !sampledData) return;

    const elapsed = clock.getElapsedTime();
    const scrollP = scrollProgressRef.current;
    const scatterAmount = Math.min(scrollP * 0.45, 0.45);

const posY = PORTRAIT_POS_Y + scrollP * 3.2;
    const cursorX = (mouseRef.current.x * viewport.width) / 2;
    const cursorY = (mouseRef.current.y * viewport.height) / 2 - posY;

    let windVx = 0;
    let windVy = 0;
    if (mouseRef.current.active) {
      if (prevCursorRef.current.initialized) {
        windVx = THREE.MathUtils.clamp(cursorX - prevCursorRef.current.x, -0.35, 0.35);
        windVy = THREE.MathUtils.clamp(cursorY - prevCursorRef.current.y, -0.35, 0.35);
      }
      prevCursorRef.current.x = cursorX;
      prevCursorRef.current.y = cursorY;
      prevCursorRef.current.initialized = true;
    } else {
      prevCursorRef.current.initialized = false;
    }

    const windSpeed = Math.hypot(windVx, windVy);
    const isMoving = mouseRef.current.active && windSpeed > 0.0003;

    // Narrow arrow-width cursor influence + smooth directional scatter + bounce-free slow return
    const brushRadius = 0.24;
    const speedFactor = THREE.MathUtils.clamp(windSpeed * 14, 0, 2.5);
    const glideBackSpeed = 0.018;

    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const { targets } = sampledData;
    const safeCount = Math.min(
      count,
      Math.floor(arr.length / 3),
      Math.floor(targets.length / 3)
    );

    for (let i = 0; i < safeCount; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      const phase = seeds[ix];
      const speed = seeds[iy];
      const breathe = seeds[iz] + scatterAmount * 0.08;

      const dirX = Math.cos(phase + i * 0.13) * scatterAmount;
      const dirY = Math.sin(phase + i * 0.17) * scatterAmount;
      const dirZ = Math.sin(phase * 1.3) * scatterAmount * 0.4;

      const goalX =
        targets[ix] * (1 + scatterAmount * 0.25) +
        dirX +
        Math.sin(elapsed * speed + phase) * breathe;
      const goalY =
        targets[iy] * (1 + scatterAmount * 0.2) +
        dirY +
        Math.cos(elapsed * speed * 0.85 + phase) * breathe;
      const goalZ = targets[iz] + dirZ;

      if (isMoving) {
        const dx = arr[ix] - cursorX;
        const dy = arr[iy] - cursorY;
        const dist = Math.hypot(dx, dy);

        if (dist < brushRadius) {
          const smoothFalloff = Math.pow(1 - dist / brushRadius, 1.5);
          const slightSpread = Math.sin(phase * 4.1 + i * 0.19) * 0.22;
          const pushX = (windVx + (-windVy) * slightSpread) * smoothFalloff * speedFactor * 0.32;
          const pushY = (windVy + windVx * slightSpread) * smoothFalloff * speedFactor * 0.32;
          const pushZ =
            Math.sin(phase * 2.5 + i * 0.17) * smoothFalloff * speedFactor * 0.03;

          velocities[ix] = velocities[ix] * 0.55 + pushX;
          velocities[iy] = velocities[iy] * 0.55 + pushY;
          velocities[iz] = velocities[iz] * 0.55 + pushZ;
        }
      }

      const nextX = arr[ix] + velocities[ix];
      const nextY = arr[iy] + velocities[iy];
      const nextZ = arr[iz] + velocities[iz];

      arr[ix] = nextX + (goalX - nextX) * glideBackSpeed;
      arr[iy] = nextY + (goalY - nextY) * glideBackSpeed;
      arr[iz] = nextZ + (goalZ - nextZ) * glideBackSpeed;

      velocities[ix] *= 0.84;
      velocities[iy] *= 0.84;
      velocities[iz] *= 0.84;
    }

    posAttr.needsUpdate = true;

    pointsRef.current.position.y = posY;
    pointsRef.current.rotation.y += (pointer.x * 0.1 - pointsRef.current.rotation.y) * 0.06;
    pointsRef.current.rotation.x += (-pointer.y * 0.06 - pointsRef.current.rotation.x) * 0.06;

    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, 0.96 * (1 - scrollP * 1.15));
  });

  if (!sampledData) return null;

  return (
    <points ref={pointsRef} geometry={geometry} position={[0, PORTRAIT_POS_Y, PORTRAIT_POS_Z]}>
      <pointsMaterial
        size={0.012}
        map={particleTexture}
        vertexColors
        transparent
        opacity={0.96}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function sampleNameParticles(count: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1400;
  canvas.height = 520;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 185px Arial Black, Arial, Helvetica, sans-serif";

  ctx.fillText("DULASH", canvas.width / 2, 165);
  ctx.fillText("ANJANA", canvas.width / 2, 365);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const validPixels: { x: number; y: number }[] = [];

  const step = 3;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const idx = (y * canvas.width + x) * 4;
      if (imgData[idx] > 128) {
        validPixels.push({ x, y });
      }
    }
  }

  for (let i = validPixels.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [validPixels[i], validPixels[j]] = [validPixels[j], validPixels[i]];
  }

  const target = new Float32Array(count * 3);
  const worldWidth = 5.4;
  const worldHeight = (canvas.height / canvas.width) * worldWidth;

  for (let i = 0; i < count; i++) {
    const p = validPixels[i % validPixels.length];
    const jitterX = (Math.random() - 0.5) * 0.022;
    const jitterY = (Math.random() - 0.5) * 0.022;

    target[i * 3] = (p.x / canvas.width - 0.5) * worldWidth + jitterX;
    target[i * 3 + 1] = (0.5 - p.y / canvas.height) * worldHeight + jitterY;
    target[i * 3 + 2] = (Math.random() - 0.5) * 0.36;
  }

  return target;
}

function sampleTwistedBoxLocalParticles(count: number) {
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 2048;
  faceCanvas.height = 256;
  const ctx = faceCanvas.getContext("2d")!;
  ctx.clearRect(0, 0, faceCanvas.width, faceCanvas.height);

  const fontSize = 195;
  ctx.font = `900 ${fontSize}px Arial, Helvetica, sans-serif`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  const metrics = ctx.measureText("PORTFOLIO");
  const inkAscent = metrics.actualBoundingBoxAscent || fontSize * 0.72;
  const inkDescent = metrics.actualBoundingBoxDescent || 0;
  const exactInkHeight = inkAscent + inkDescent;

  const targetHeight = 192;
  const scaleY = targetHeight / exactInkHeight;
  const scaleX = (faceCanvas.width * 0.95) / metrics.width;
  const baselineOffset = (inkAscent - inkDescent) / 2;

  ctx.save();
  ctx.translate(faceCanvas.width / 2, faceCanvas.height / 2);
  ctx.scale(scaleX, scaleY);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("PORTFOLIO", 0, baselineOffset);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, faceCanvas.width, faceCanvas.height).data;
  const letterPixels: { nx: number; ny: number }[] = [];

  for (let y = 0; y < faceCanvas.height; y += 2) {
    for (let x = 0; x < faceCanvas.width; x += 2) {
      const idx = (y * faceCanvas.width + x) * 4;
      if (imgData[idx + 3] > 140) {
        letterPixels.push({
          nx: x / faceCanvas.width - 0.5,
          ny: 0.5 - y / faceCanvas.height,
        });
      }
    }
  }

  for (let i = letterPixels.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [letterPixels[i], letterPixels[j]] = [letterPixels[j], letterPixels[i]];
  }

  const local = new Float32Array(count * 3);
  if (letterPixels.length === 0) return local;

  for (let i = 0; i < count; i++) {
    const lp = letterPixels[i % letterPixels.length];
    const bx = lp.nx * TWISTED_BOX_LENGTH + (Math.random() - 0.5) * 0.015;
    const by = lp.ny * TWISTED_BOX_SIZE + (Math.random() - 0.5) * 0.015;
    const bz = TWISTED_BOX_SIZE * 0.5 + (Math.random() - 0.5) * 0.015;

    const twistAngle = (bx / TWISTED_BOX_LENGTH) * TWISTED_BOX_TOTAL_TWIST;
    const cosT = Math.cos(twistAngle);
    const sinT = Math.sin(twistAngle);

    local[i * 3] = bx;
    local[i * 3 + 1] = by * cosT - bz * sinT;
    local[i * 3 + 2] = by * sinT + bz * cosT;
  }

  return local;
}

interface ProtonMorphTransitionProps {
  portraitData: { targets: Float32Array; colors: Float32Array } | null;
  sharedBoxRollRef: React.MutableRefObject<number>;
  leftTextParticles: Float32Array | null;
  rightTextParticles: Float32Array | null;
  onReadyToExplode: () => void;
  onStartReveal: () => void;
  onComplete: () => void;
  forceExplode: boolean;
}

function ProtonMorphTransition({
  portraitData,
  sharedBoxRollRef,
  leftTextParticles,
  rightTextParticles,
  onReadyToExplode,
  onStartReveal,
  onComplete,
  forceExplode,
}: ProtonMorphTransitionProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const startTimeRef = useRef<number | null>(null);
  const readyNotifiedRef = useRef(false);
  const revealStartedRef = useRef(false);
  const completedRef = useRef(false);

  const transitionActiveRef = useRef(false);
  const transitionStartRef = useRef<number | null>(null);

  const { viewport } = useThree();
  const count = 11000;

  const portraitEnd = portraitData ? Math.floor(count * 0.44) : 0;
  const leftTextEnd = leftTextParticles ? portraitEnd + Math.floor(count * 0.19) : portraitEnd;
  const rightTextEnd = rightTextParticles ? leftTextEnd + Math.floor(count * 0.19) : leftTextEnd;
  const boxCount = Math.max(0, count - rightTextEnd);

  const glowTexture = useMemo(() => createMonoGlowTexture(), []);

  useEffect(() => {
    return () => {
      glowTexture.dispose();
    };
  }, [glowTexture]);

  const boxLocalParticles = useMemo(
    () => sampleTwistedBoxLocalParticles(boxCount),
    [boxCount]
  );

  const { initialPos, nameTargetPos, explodeVel, randomSeeds, colors } = useMemo(() => {
    const initial = new Float32Array(count * 3);
    const nameTarget = sampleNameParticles(count);
    const vel = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);

    const colorBright = new THREE.Color("#FFFFFF");
    const colorSilver = new THREE.Color("#9E9E9E");
    const colorSoftWhite = new THREE.Color("#EAEAEA");

    for (let i = 0; i < count; i++) {
      const spreadRadius = 2.8 + Math.random() * 5.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      initial[i * 3] = spreadRadius * Math.sin(phi) * Math.cos(theta);
      initial[i * 3 + 1] = spreadRadius * Math.sin(phi) * Math.sin(theta);
      initial[i * 3 + 2] = spreadRadius * Math.cos(phi);

      const tx = nameTarget[i * 3];
      const ty = nameTarget[i * 3 + 1];
      const tz = nameTarget[i * 3 + 2];
      const len = Math.hypot(tx, ty, tz) || 1;
      const speed = 3.2 + Math.random() * 5.2;

      vel[i * 3] = (tx / len + (Math.random() - 0.5) * 1.1) * speed;
      vel[i * 3 + 1] = (ty / len + (Math.random() - 0.5) * 1.1) * speed;
      vel[i * 3 + 2] = (tz / len + (Math.random() - 0.3) * 1.4) * speed;

      seeds[i * 3] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 1] = 0.7 + Math.random() * 1.3;
      seeds[i * 3 + 2] = (Math.random() - 0.5) * 2;

      const mix = Math.random();
      const c = mix > 0.85 ? colorBright : colorSilver.clone().lerp(colorSoftWhite, Math.random());
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }

    return {
      initialPos: initial,
      nameTargetPos: nameTarget,
      explodeVel: vel,
      randomSeeds: seeds,
      colors: cols,
    };
  }, [count]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(initialPos), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [initialPos, colors]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock, pointer }) => {
    if (!pointsRef.current) return;

    const now = clock.getElapsedTime();
    if (startTimeRef.current === null) {
      startTimeRef.current = now;
    }

    const elapsed = now - startTimeRef.current;

    let nameMorph = 0;
    if (elapsed > 0.9) {
      const raw = Math.min((elapsed - 0.9) / 1.3, 1);
      nameMorph = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
    }

    const isNameFormed = elapsed >= 2.15;
    if (isNameFormed && !readyNotifiedRef.current) {
      readyNotifiedRef.current = true;
      onReadyToExplode();
    }

    if (isNameFormed && !transitionActiveRef.current && forceExplode) {
      transitionActiveRef.current = true;
      transitionStartRef.current = now;
    }

    let tElapsed = 0;
    let burstArc = 0;
    let buildProgress = 0;
    let fadeOutProgress = 0;

    if (transitionActiveRef.current && transitionStartRef.current !== null) {
      tElapsed = now - transitionStartRef.current;

      const rawBurst = Math.min(tElapsed / 2.2, 1);
      burstArc = Math.sin(rawBurst * Math.PI) * (1 - rawBurst * 0.45);

      if (tElapsed > 0.7) {
        const rawBuild = Math.min((tElapsed - 0.7) / 2.3, 1);
        buildProgress =
          rawBuild < 0.5
            ? 4 * rawBuild * rawBuild * rawBuild
            : 1 - Math.pow(-2 * rawBuild + 2, 3) / 2;
      }

      if (tElapsed >= 2.75 && !revealStartedRef.current) {
        revealStartedRef.current = true;
        onStartReveal();
      }

      if (tElapsed > 2.95) {
        fadeOutProgress = Math.min((tElapsed - 2.95) / 0.75, 1);
      }
    }

    const nameResponsiveScale = Math.min(1, viewport.width / 7.8);
    const currentScale = nameResponsiveScale + (1 - nameResponsiveScale) * buildProgress;
    pointsRef.current.scale.setScalar(currentScale);

    const rollAngle = sharedBoxRollRef.current;
    const cosR = Math.cos(rollAngle);
    const sinR = Math.sin(rollAngle);

    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    const leftLen = leftTextParticles ? Math.max(leftTextParticles.length / 3, 1) : 1;
    const rightLen = rightTextParticles ? Math.max(rightTextParticles.length / 3, 1) : 1;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      const phase = randomSeeds[ix];
      const speed = randomSeeds[iy];

      const swirlAngle = elapsed * speed * 1.7 + phase;
      const swirlAmp = (1 - nameMorph) * 0.7;

      const sx =
        initialPos[ix] * Math.cos(swirlAngle * 0.35) -
        initialPos[iz] * Math.sin(swirlAngle * 0.35) +
        Math.sin(swirlAngle) * swirlAmp;
      const sy = initialPos[iy] + Math.cos(swirlAngle * 1.2) * swirlAmp;
      const sz =
        initialPos[ix] * Math.sin(swirlAngle * 0.35) +
        initialPos[iz] * Math.cos(swirlAngle * 0.35);

      const aliveJitter =
        nameMorph * (1 - buildProgress) * 0.004 * Math.sin(elapsed * 3.0 + phase);

      const nx = sx + (nameTargetPos[ix] - sx) * nameMorph + aliveJitter;
      const ny = sy + (nameTargetPos[iy] - sy) * nameMorph + aliveJitter;
      const nz = sz + (nameTargetPos[iz] - sz) * nameMorph;

      if (transitionActiveRef.current) {
        const explodedX = nx + explodeVel[ix] * burstArc * 0.65;
        const explodedY = ny + explodeVel[iy] * burstArc * 0.65;
        const explodedZ = nz + explodeVel[iz] * burstArc * 0.65;

        let targetX = 0;
        let targetY = 0;
        let targetZ = 0;

        if (i < portraitEnd && portraitData) {
          const pIdx = (i * 3) % portraitData.targets.length;
          targetX = portraitData.targets[pIdx];
          targetY = portraitData.targets[pIdx + 1] + PORTRAIT_POS_Y;
          targetZ = portraitData.targets[pIdx + 2] + PORTRAIT_POS_Z;
        } else if (i < leftTextEnd && leftTextParticles) {
          const lIdx = ((i - portraitEnd) % leftLen) * 3;
          targetX = leftTextParticles[lIdx];
          targetY = leftTextParticles[lIdx + 1];
          targetZ = leftTextParticles[lIdx + 2];
        } else if (i < rightTextEnd && rightTextParticles) {
          const rIdx = ((i - leftTextEnd) % rightLen) * 3;
          targetX = rightTextParticles[rIdx];
          targetY = rightTextParticles[rIdx + 1];
          targetZ = rightTextParticles[rIdx + 2];
        } else if (boxLocalParticles.length > 0) {
          const bIdx = ((i - rightTextEnd) * 3) % boxLocalParticles.length;
          const bx = boxLocalParticles[bIdx];
          const by = boxLocalParticles[bIdx + 1];
          const bz = boxLocalParticles[bIdx + 2];

          const ry = by * cosR - bz * sinR;
          const rz = by * sinR + bz * cosR;

          targetX = bx * TWISTED_BOX_SCALE;
          targetY = ry * TWISTED_BOX_SCALE + TWISTED_BOX_POS_Y;
          targetZ = rz * TWISTED_BOX_SCALE + TWISTED_BOX_POS_Z;
        }

        arr[ix] = explodedX + (targetX - explodedX) * buildProgress;
        arr[iy] = explodedY + (targetY - explodedY) * buildProgress;
        arr[iz] = explodedZ + (targetZ - explodedZ) * buildProgress;
      } else {
        arr[ix] = nx;
        arr[iy] = ny;
        arr[iz] = nz;
      }
    }

    posAttr.needsUpdate = true;

    if (nameMorph < 1) {
      pointsRef.current.rotation.y = (1 - nameMorph) * Math.PI * 2;
      pointsRef.current.rotation.x = (1 - nameMorph) * 0.5;
    } else if (!transitionActiveRef.current) {
      pointsRef.current.rotation.y +=
        (pointer.x * 0.08 - pointsRef.current.rotation.y) * 0.06;
      pointsRef.current.rotation.x +=
        (-pointer.y * 0.05 - pointsRef.current.rotation.x) * 0.06;
    } else {
      pointsRef.current.rotation.y *= 1 - buildProgress;
      pointsRef.current.rotation.x *= 1 - buildProgress;
    }

    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = 1 - fadeOutProgress;

    if (tElapsed >= 3.7 && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.048}
        map={glowTexture}
        vertexColors
        transparent
        opacity={1}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function createBoxFaceTexture(style: "solid" | "outline", rotate180 = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const fontSize = 390;
  ctx.font = `900 ${fontSize}px Arial, Helvetica, sans-serif`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  const metrics = ctx.measureText("PORTFOLIO");
  const inkAscent = metrics.actualBoundingBoxAscent || fontSize * 0.72;
  const inkDescent = metrics.actualBoundingBoxDescent || 0;
  const exactInkHeight = inkAscent + inkDescent;

  const targetHeight = 385;
  const scaleY = targetHeight / exactInkHeight;
  const scaleX = (canvas.width * 0.95) / metrics.width;
  const baselineOffset = (inkAscent - inkDescent) / 2;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  if (rotate180) {
    ctx.rotate(Math.PI);
  }
  ctx.scale(scaleX, scaleY);

  if (style === "solid") {
    ctx.fillStyle = "#ff0000";
    ctx.fillText("PORTFOLIO", 0, baselineOffset);
  } else {
    ctx.lineWidth = 8;
    ctx.lineJoin = "miter";
    ctx.strokeStyle = "#fFFFff";
    ctx.strokeText("PORTFOLIO", 0, baselineOffset);
  }

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 16;
  return texture;
}

function createSpringTwistedBoxGeometry() {
  const geo = new THREE.BoxGeometry(TWISTED_BOX_LENGTH, TWISTED_BOX_SIZE, TWISTED_BOX_SIZE, 128, 6, 6);

  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const t = x / TWISTED_BOX_LENGTH;
    const angle = t * TWISTED_BOX_TOTAL_TWIST;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    pos.setY(i, y * cosA - z * sinA);
    pos.setZ(i, y * sinA + z * cosA);
  }

  geo.computeVertexNormals();
  return geo;
}

function RollingTwistedBox({
  sharedBoxRollRef,
  scrollProgressRef,
}: {
  sharedBoxRollRef: React.MutableRefObject<number>;
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  const outerGroupRef = useRef<THREE.Group>(null);
  const rollRef = useRef<THREE.Group>(null);
  const boxGeometry = useMemo(() => createSpringTwistedBoxGeometry(), []);

  const materials = useMemo(() => {
    const transparentCap = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const solidFront = new THREE.MeshBasicMaterial({
      map: createBoxFaceTexture("solid", false),
      transparent: true,
      side: THREE.FrontSide,
      depthWrite: false,
    });

    const outlineTop = new THREE.MeshBasicMaterial({
      map: createBoxFaceTexture("outline", false),
      transparent: true,
      side: THREE.FrontSide,
      depthWrite: false,
    });

    const solidBack = new THREE.MeshBasicMaterial({
      map: createBoxFaceTexture("solid", true),
      transparent: true,
      side: THREE.FrontSide,
      depthWrite: false,
    });

    const outlineBottom = new THREE.MeshBasicMaterial({
      map: createBoxFaceTexture("outline", false),
      transparent: true,
      side: THREE.FrontSide,
      depthWrite: false,
    });

    return [
      transparentCap,
      transparentCap,
      outlineTop,
      outlineBottom,
      solidFront,
      solidBack,
    ];
  }, []);

  useEffect(() => {
    return () => {
      boxGeometry.dispose();
      materials.forEach((m, idx) => {
        if (idx >= 2 && m.map) m.map.dispose();
        m.dispose();
      });
    };
  }, [boxGeometry, materials]);

  useFrame((_, delta) => {
    sharedBoxRollRef.current += delta * 0.85;
    if (rollRef.current) {
      rollRef.current.rotation.x = sharedBoxRollRef.current;
    }
    if (outerGroupRef.current) {
      outerGroupRef.current.position.y = TWISTED_BOX_POS_Y + scrollProgressRef.current * 4.2;
    }
  });

  return (
    <group
      ref={outerGroupRef}
      position={[0, TWISTED_BOX_POS_Y, TWISTED_BOX_POS_Z]}
      scale={TWISTED_BOX_SCALE}
    >
      <group ref={rollRef} rotation={[TWISTED_BOX_INITIAL_TILT, 0, 0]}>
        <mesh geometry={boxGeometry} material={materials} />
      </group>
    </group>
  );
}

const CARDS = [
  { id: 1, title: "Project 01", tag: "Web App", bg: "#0C0C0C", text: "#FFFFFF", rotate: -18, y: 45 },
  { id: 2, title: "UI / UX", tag: "Design System", bg: "#FFFFFF", text: "#050505", rotate: -9, y: 15 },
  { id: 3, title: "ABOUT ME", tag: "Full-Stack Dev", bg: "#171717", text: "#FFFFFF", rotate: 0, y: 0 },
  { id: 4, title: "Project 02", tag: "3D Interactive", bg: "#E5E5E5", text: "#050505", rotate: 9, y: 15 },
  { id: 5, title: "Project 03", tag: "Mobile App", bg: "#090909", text: "#FFFFFF", rotate: 18, y: 45 },
];

export default function PortfolioPage() {
  const [introDone, setIntroDone] = useState(false);
  const [revealPortfolio, setRevealPortfolio] = useState(false);
  const [readyToExplode, setReadyToExplode] = useState(false);
  const [forceExplode, setForceExplode] = useState(false);
  const [selectedCard, setSelectedCard] = useState<(typeof CARDS)[0] | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [portraitSampleData, setPortraitSampleData] = useState<{
    targets: Float32Array;
    colors: Float32Array;
  } | null>(null);

  const [leftTextParticles, setLeftTextParticles] = useState<Float32Array | null>(null);
  const [rightTextParticles, setRightTextParticles] = useState<Float32Array | null>(null);

  const heroSectionRef = useRef<HTMLElement>(null);
  const aboutWrapperRef = useRef<HTMLDivElement>(null);
  const leftHeadingRef = useRef<HTMLHeadingElement>(null);
  const rightRoleRef = useRef<HTMLParagraphElement>(null);

  const [heroInView, setHeroInView] = useState(false);
  const [typingCycleKey, setTypingCycleKey] = useState(0);
  const wasOutOfViewRef = useRef(true);

  const [typedGreeting, setTypedGreeting] = useState("");
  const [typedName, setTypedName] = useState("");
  const [typedRole, setTypedRole] = useState("");

  const globalMouseRef = useRef({ x: 0, y: 0, active: false });
  const scrollProgressRef = useRef(0);
  const sharedBoxRollRef = useRef(TWISTED_BOX_INITIAL_TILT);

  const syncPlainTextParticleTargets = useCallback(() => {
    const leftEl = leftHeadingRef.current;
    const rightEl = rightRoleRef.current;

    if (leftEl) {
      const rectL = leftEl.getBoundingClientRect();
      const csL = window.getComputedStyle(leftEl);
      const fontL = parseFloat(csL.fontSize) || 64;
      const lhL = parseFloat(csL.lineHeight) || fontL * 1.1;
      const boxL = rectToWorldBox(rectL);
      setLeftTextParticles(
        samplePlainTextWorldParticles(["DULASH", "ANJANA"], boxL, "left", fontL, lhL, 2100)
      );
    }

    if (rightEl) {
      const rectR = rightEl.getBoundingClientRect();
      const csR = window.getComputedStyle(rightEl);
      const fontR = parseFloat(csR.fontSize) || 64;
      const lhR = parseFloat(csR.lineHeight) || fontR * 1.1;
      const boxR = rectToWorldBox(rectR);
      setRightTextParticles(
        samplePlainTextWorldParticles(
          ["FULL STACK", "WEB", "DEVELOPER"],
          boxR,
          "right",
          fontR,
          lhR,
          2100
        )
      );
    }
  }, []);

  useEffect(() => {
    const debounceTimer = setTimeout(syncPlainTextParticleTargets, 180);
    window.addEventListener("resize", syncPlainTextParticleTargets);
    return () => {
      clearTimeout(debounceTimer);
      window.removeEventListener("resize", syncPlainTextParticleTargets);
    };
  }, [syncPlainTextParticleTargets, typedName, typedRole]);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) {
        setPortraitSampleData(
          samplePortraitParticles(img, 80000, {
            contrast: 1.35,
            brightnessThreshold: 0.04,
            bottomFadeStart: 0.38,
            edgeFeather: 0.08,
          })
        );
      }
    };
    img.src = "/images/me-halftone.png";
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (introDone || forceExplode) return;

    const autoTimer = setTimeout(() => {
      setForceExplode(true);
    }, 4000);

    return () => clearTimeout(autoTimer);
  }, [introDone, forceExplode]);

  // Trigger typing animation on initial load/refresh and whenever scrolling back into hero
  useEffect(() => {
    const el = heroSectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHeroInView(true);
          if (wasOutOfViewRef.current) {
            wasOutOfViewRef.current = false;
            setTypingCycleKey((prev) => prev + 1);
          }
        } else {
          setHeroInView(false);
          wasOutOfViewRef.current = true;
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Type "Hello, I'm" then "DULASH ANJANA"
  useEffect(() => {
    if (!revealPortfolio || !heroInView) return;

    let cancelled = false;
    const greetingText = "Hello, I'm";
    const nameText = "DULASH ANJANA";

    setTypedGreeting("");
    setTypedName("");

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const runNameTypewriter = async () => {
      await sleep(160);
      for (let i = 1; i <= greetingText.length; i++) {
        if (cancelled) return;
        setTypedGreeting(greetingText.slice(0, i));
        await sleep(55);
      }

      await sleep(140);
      for (let i = 1; i <= nameText.length; i++) {
        if (cancelled) return;
        setTypedName(nameText.slice(0, i));
        await sleep(65);
      }
    };

    runNameTypewriter();
    return () => {
      cancelled = true;
    };
  }, [revealPortfolio, heroInView, typingCycleKey]);

  // Type "FULL STACK / WEB / DEVELOPER" -> backspace -> type "MOBILE / DEVELOPER" -> loop
  useEffect(() => {
    if (!revealPortfolio || !heroInView) return;

    let cancelled = false;
    const roles = [
      "FULL STACK\nWEB\nDEVELOPER",
      "MOBILE\nDEVELOPER",
    ];

    setTypedRole("");
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const runRoleLoop = async () => {
      await sleep(520);
      let roleIdx = 0;

      while (!cancelled) {
        const currentRole = roles[roleIdx % roles.length];

        for (let i = 1; i <= currentRole.length; i++) {
          if (cancelled) return;
          setTypedRole(currentRole.slice(0, i));
          await sleep(48);
        }

        await sleep(1450);

        for (let i = currentRole.length - 1; i >= 0; i--) {
          if (cancelled) return;
          setTypedRole(currentRole.slice(0, i));
          await sleep(26);
        }

        await sleep(320);
        roleIdx += 1;
      }
    };

    runRoleLoop();
    return () => {
      cancelled = true;
    };
  }, [revealPortfolio, heroInView, typingCycleKey]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      globalMouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      globalMouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
      globalMouseRef.current.active = true;
    };

    const handlePointerLeave = () => {
      globalMouseRef.current.active = false;
    };

    const handleScroll = () => {
      const heroHeight = Math.max(window.innerHeight, 1);
      scrollProgressRef.current = Math.min(Math.max(window.scrollY / heroHeight, 0), 1);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToAbout = () => {
    aboutWrapperRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToCards = () => {
    const el = document.getElementById("projects-section");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className={`${alexBrush.variable} ${anton.variable}`}>
      <AnimatePresence>
        {!introDone && (
          <motion.div
            key="proton-intro"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: "easeOut" }}
            onClick={() => {
              if (readyToExplode) setForceExplode(true);
            }}
            style={{
              background: revealPortfolio
                ? "transparent"
                : "radial-gradient(circle at 50% 45%, #121212 0%, #000000 100%)",
            }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden cursor-pointer transition-colors duration-700"
          >
            <div className="w-full h-full">
              <Canvas camera={{ position: [0, 0, 6.2], fov: 36 }} dpr={[1, 2]}>
                <ProtonMorphTransition
                  portraitData={portraitSampleData}
                  sharedBoxRollRef={sharedBoxRollRef}
                  leftTextParticles={leftTextParticles}
                  rightTextParticles={rightTextParticles}
                  onReadyToExplode={() => setReadyToExplode(true)}
                  forceExplode={forceExplode}
                  onStartReveal={() => setRevealPortfolio(true)}
                  onComplete={() => setIntroDone(true)}
                />
              </Canvas>
            </div>

            {!revealPortfolio && (
              <div className="absolute bottom-8 inset-x-0 flex flex-col items-center gap-3 pointer-events-auto">
                <p className="text-[11px] font-mono uppercase tracking-[0.32em] text-white/90 animate-pulse text-center px-4">
                  {forceExplode
                    ? "Building Portfolio..."
                    : readyToExplode
                    ? "Entering Portfolio Shortly..."
                    : "Assembling Identity..."}
                </p>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setRevealPortfolio(true);
                    setIntroDone(true);
                  }}
                  className="text-[10px] font-mono uppercase tracking-widest text-white/50 hover:text-white transition cursor-pointer"
                >
                  Skip →
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: revealPortfolio ? 1 : 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{
          background: "radial-gradient(circle at 50% 45%, #121212 0%, #000000 100%)",
        }}
        className="relative w-full bg-black text-white select-none overflow-x-clip"
      >
        <div  //edited color blend
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 72%, transparent 98%)",
            maskImage:
              "linear-gradient(to bottom, black 0%, black 72%, transparent 98%)",
          }}
        >
          <Canvas camera={{ position: [0, 0, 6.2], fov: 36 }} dpr={[1, 2]}>
            <AmbientInteractiveParticles mouseRef={globalMouseRef} />
            <ParticlePortrait
              sampledData={portraitSampleData}
              scrollProgressRef={scrollProgressRef}
              mouseRef={globalMouseRef}
            />
            <RollingTwistedBox
              sharedBoxRollRef={sharedBoxRollRef}
              scrollProgressRef={scrollProgressRef}
            />
          </Canvas>
        </div>

        <section
          ref={heroSectionRef}
          className="relative z-10 min-h-screen w-full flex flex-col justify-between px-4 py-6 sm:px-8 sm:py-8 md:px-12 md:py-10 overflow-hidden"
        >
          <div className="pointer-events-none absolute inset-0 grid grid-cols-4 grid-rows-3 p-6 sm:p-8 md:p-12 opacity-30 text-xs font-mono text-white/70">
            <span>+</span><span className="text-center">+</span><span className="text-center">+</span><span className="text-right">+</span>
            <span>+</span><span className="text-center">+</span><span className="text-center">+</span><span className="text-right">+</span>
            <span className="self-end">+</span><span className="self-end text-center">+</span><span className="self-end text-center">+</span><span className="self-end text-right">+</span>
          </div>

          <header className="relative z-10 w-full max-w-[1680px] mx-auto flex items-start justify-between pt-1">
            <div
              style={{ fontSize: "clamp(1rem, 1.45vw, 1.5rem)" }}
              className="font-black tracking-tight leading-none uppercase text-white"
            ></div>
            <button
              onClick={scrollToCards}
              aria-label="Scroll to projects"
              className="h-10 w-10 sm:h-11 sm:w-11 rounded-full border-2 border-white text-white flex items-center justify-center font-bold hover:bg-white hover:text-black transition cursor-pointer"
            >
              ◉
            </button>
          </header>

          <div className="pointer-events-none relative z-10 w-full max-w-[1680px] mx-auto flex-1 flex flex-col md:flex-row md:items-start justify-between gap-6 pt-6 sm:pt-8 md:pt-10 px-1 sm:px-4 md:px-6 lg:px-10">
            <div className="flex flex-col items-start text-white select-none shrink-0">
              <span
                style={{
                  fontFamily: "var(--font-alex-brush), cursive",
                  fontSize: "clamp(1.5rem, 2.5vw, 2.5rem)",
                }}
                className="min-h-[1.2em] leading-none tracking-wide text-white/95 mb-1.5 pl-0.5"
              >
                {typedGreeting}
                <span className="inline-block w-[2px] h-[0.8em] bg-white/80 ml-1 animate-pulse align-middle" />
              </span>
              <h1
                ref={leftHeadingRef}
                style={{
                  fontFamily: "var(--font-anton), sans-serif",
                  fontSize: "clamp(1.5rem, 3.4vw, 5rem)",
                }}
                className="min-h-[1.1em] uppercase leading-[1.1] tracking-[0.02em] text-white"
              >
                {typedName}
              </h1>
            </div>

            <div className="flex flex-col items-start md:items-end text-left md:text-right text-white select-none shrink-0 pt-1 md:pt-1">
              <span
                style={{ fontSize: "clamp(0.65rem, 0.85vw, 0.85rem)" }}
                className="font-mono uppercase tracking-[0.28em] text-neutral-400 mb-1.5"
              >
                ● SPECIALIZATION
              </span>
              <p
                ref={rightRoleRef}
                style={{
                  fontFamily: "var(--font-anton), sans-serif",
                  fontSize: "clamp(2.5rem, 5.4vw, 5rem)",
                }}
                className="min-h-[3.3em] whitespace-pre-line uppercase leading-[1.1] tracking-[0.02em] text-white"
              >
                {typedRole}
                <span className="inline-block w-[4px] h-[0.78em] bg-white/85 ml-1.5 animate-pulse align-baseline" />
              </p>
            </div>
          </div>

          <div className="relative z-10 w-full max-w-[1680px] mx-auto flex flex-col items-center justify-end pb-2 gap-3">
            <div className="w-full flex justify-between items-center text-[10px] sm:text-xs font-bold tracking-widest uppercase px-1 sm:px-4 text-white/90">
              <span className="flex items-center gap-2"></span>
              <span className="flex items-center gap-2 text-neutral-300 text-right"></span>
            </div>

            <button
              onClick={scrollToAbout}
              className="text-[11px] font-mono uppercase tracking-[0.25em] text-white/70 hover:text-white transition cursor-pointer"
            >
              Scroll Down ↓
            </button>
          </div>
        </section>

        <div ref={aboutWrapperRef}>
          <AboutAndSpecializations />
        </div>

        <section
          id="projects-section"
          className="relative z-10 w-full flex flex-col items-center justify-between pt-16 pb-10 px-4 md:px-12 border-t border-white/15 bg-black"
        >
          <div className="text-center mb-10">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-neutral-400 mb-2">
              Selected Works &amp; Profile
            </p>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight uppercase text-white">
              Explore My Cards
            </h2>
          </div>

          <div className="relative z-20 flex flex-wrap md:flex-nowrap items-end justify-center gap-3 md:gap-0 md:-space-x-5 max-w-6xl mb-[-48px] md:mb-[-72px]">
            {CARDS.map((card, index) => {
              const isCenter = card.id === 3;
              const offsetFromCenter = index - 2;
              const radialAngle = offsetFromCenter * 12;
              const arcY =
                Math.abs(offsetFromCenter) * 16 + Math.pow(Math.abs(offsetFromCenter), 2) * 4;

              return (
                <div
                  key={card.id}
                  onClick={() => (isCenter ? setAboutOpen(true) : setSelectedCard(card))}
                  style={{
                    backgroundColor: card.bg,
                    color: card.text,
                    transform: `translateY(${arcY}px) rotate(${radialAngle}deg)`,
                    transformOrigin: "50% 145%",
                    zIndex: isCenter ? 30 : 20 - Math.abs(offsetFromCenter) * 3,
                  }}
                  className="w-40 h-56 sm:w-48 sm:h-68 md:w-56 md:h-80 rounded-2xl shadow-[0_22px_55px_rgba(0,0,0,0.9)] p-5 md:p-6 flex flex-col justify-between cursor-pointer border border-white/25 transition-transform duration-300 hover:-translate-y-4 hover:scale-105 hover:z-50"
                >
                  <span className="text-[11px] font-mono uppercase opacity-75">{card.tag}</span>
                  <h3 className="text-xl md:text-2xl font-black tracking-tight">{card.title}</h3>
                </div>
              );
            })}
          </div>

          <div className="relative z-10 w-full flex justify-center overflow-hidden pt-2 select-none">
            <div className="relative w-[560px] h-[280px] sm:w-[700px] sm:h-[350px] md:w-[860px] md:h-[430px] flex items-start justify-center bg-transparent">
              <svg
                viewBox="0 0 1000 1000"
                style={{ animation: "spin 38s linear infinite" }}
                className="w-[560px] h-[560px] sm:w-[700px] sm:h-[700px] md:w-[860px] md:h-[860px] shrink-0 pointer-events-none"
              >
                <defs>
                  <path
                    id="fullPortfolioCircle"
                    d="M 500, 500 m -402, 0 a 402,402 0 1,1 804,0 a 402,402 0 1,1 -804,0"
                  />
                </defs>

                <circle
                  cx="500"
                  cy="500"
                  r="462"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.8"
                  strokeDasharray="9 9"
                />

                <text
                  fill="#D4D4D4"
                  fontSize="16"
                  fontWeight="800"
                  letterSpacing="6.5"
                  className="uppercase"
                >
                  <textPath
                    href="#fullPortfolioCircle"
                    startOffset="0%"
                    textLength="2520"
                    lengthAdjust="spacing"
                  >
                    PORTFOLIO • PORTFOLIO • PORTFOLIO • PORTFOLIO • PORTFOLIO • PORTFOLIO • PORTFOLIO • PORTFOLIO •
                  </textPath>
                </text>
              </svg>

              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                aria-label="Open About Me"
                className="absolute top-12 sm:top-14 md:top-18 z-30 flex flex-col items-center gap-1 text-white hover:scale-105 transition cursor-pointer"
              >
                <span className="text-xs leading-none">▲</span>
                <span className="text-base sm:text-lg md:text-xl font-black tracking-[0.22em] uppercase">
                  ME
                </span>
              </button>

              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                aria-label="Back to top"
                className="absolute bottom-5 z-30 h-9 w-9 rounded-full border border-white/25 bg-black/50 text-white flex items-center justify-center text-sm hover:bg-white hover:text-black transition cursor-pointer"
              >
                ↑
              </button>
            </div>
          </div>
        </section>

        <AboutFaceModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />

        {selectedCard && (
          <div
            onClick={() => setSelectedCard(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0D0D0D] text-white border border-white/25 rounded-3xl max-w-md w-full p-8 shadow-2xl"
            >
              <p className="text-xs font-mono uppercase text-neutral-400 mb-1">{selectedCard.tag}</p>
              <h2 className="text-3xl font-black mb-4">{selectedCard.title}</h2>
              <p className="text-sm text-neutral-300 mb-6">
                Add your project description, tech stack, GitHub link, and live demo link here.
              </p>
              <button
                onClick={() => setSelectedCard(null)}
                className="px-5 py-2.5 rounded-full bg-white text-black text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </motion.main>
    </div>
  );
}