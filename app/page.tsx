"use client";

import React, { useRef, useMemo, useState, useEffect } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { motion, AnimatePresence } from "framer-motion";
import AboutFaceModal from "@/components/ui/AboutFaceModal";

// Generate soft glowing radial sprite texture for luminous protons
function createProtonGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.25, "rgba(124, 255, 77, 0.95)");
  gradient.addColorStop(0.6, "rgba(0, 200, 83, 0.38)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  return new THREE.CanvasTexture(canvas);
}

// Ambient free-space particles that drift across the entire page and get pushed away by the cursor
function AmbientInteractiveParticles({
  mouseRef,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number; active: boolean }>;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const { viewport } = useThree();
  const count = 2800;
  const glowTexture = useMemo(() => createProtonGlowTexture(), []);

  const { basePos, currentPos, velocities, seeds, colors } = useMemo(() => {
    const base = new Float32Array(count * 3);
    const curr = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const sds = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);

    const colorBright = new THREE.Color("#7CFF4D");
    const colorDeep = new THREE.Color("#00C853");
    const colorCore = new THREE.Color("#F0FFE5");

    const spreadW = Math.max(viewport.width * 1.35, 12);
    const spreadH = Math.max(viewport.height * 1.35, 8);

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
      sds[i * 3 + 2] = 0.15 + Math.random() * 0.35;

      const mix = Math.random();
      const c = mix > 0.86 ? colorCore : colorDeep.clone().lerp(colorBright, Math.random());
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

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;

    const elapsed = clock.getElapsedTime();
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    const cursorX = (mouseRef.current.x * viewport.width) / 2;
    const cursorY = (mouseRef.current.y * viewport.height) / 2;
    const isMouseActive = mouseRef.current.active;

    const repelRadius = 1.25;
    const pushStrength = 0.042;
    const springReturn = 0.025;
    const damping = 0.88;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      const phase = seeds[ix];
      const speed = seeds[iy];
      const amp = seeds[iz];

      // Gentle floating drift target
      const targetX = basePos[ix] + Math.sin(elapsed * speed + phase) * amp;
      const targetY = basePos[iy] + Math.cos(elapsed * speed * 0.85 + phase) * amp;
      const targetZ = basePos[iz] + Math.sin(elapsed * speed * 0.6 + phase) * (amp * 0.5);

      let x = arr[ix];
      let y = arr[iy];
      let z = arr[iz];

      // Repel particles away when cursor moves near them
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

      // Smooth spring return + momentum damping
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
        size={0.042}
        map={glowTexture}
        vertexColors
        transparent
        opacity={0.78}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// Sample 3D particle coordinates for "DULASH ANJANA"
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

// Sample 3D particle coordinates that assemble the Portfolio Hero (center block + "PORTFOLIO" text)
function samplePortfolioBuildParticles(count: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 360;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 220px Arial Black, Arial, Helvetica, sans-serif";
  ctx.fillText("PORTFOLIO", canvas.width / 2, canvas.height / 2);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const textPixels: { x: number; y: number }[] = [];

  for (let y = 0; y < canvas.height; y += 3) {
    for (let x = 0; x < canvas.width; x += 3) {
      const idx = (y * canvas.width + x) * 4;
      if (imgData[idx] > 128) {
        textPixels.push({ x, y });
      }
    }
  }

  for (let i = textPixels.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [textPixels[i], textPixels[j]] = [textPixels[j], textPixels[i]];
  }

  const target = new Float32Array(count * 3);
  const textSplit = Math.floor(count * 0.62);

  for (let i = 0; i < textSplit; i++) {
    const p = textPixels[i % textPixels.length];
    const nx = p.x / canvas.width - 0.5;
    const ny = 0.5 - p.y / canvas.height;

    target[i * 3] = nx * 7.6 + (Math.random() - 0.5) * 0.02;
    target[i * 3 + 1] = ny * 1.18 + Math.sin(nx * 3.2) * 0.14;
    target[i * 3 + 2] = 0.35 + (Math.random() - 0.5) * 0.25;
  }

  for (let i = textSplit; i < count; i++) {
    target[i * 3] = (Math.random() - 0.5) * 2.02;
    target[i * 3 + 1] = (Math.random() - 0.5) * 3.8;
    target[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
  }

  return target;
}

interface ProtonMorphTransitionProps {
  onReadyToExplode: () => void;
  onStartReveal: () => void;
  onComplete: () => void;
  forceExplode: boolean;
}

function ProtonMorphTransition({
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

  const prevPointerRef = useRef(new THREE.Vector2(0, 0));
  const hoverChargeRef = useRef(0);
  const transitionActiveRef = useRef(false);
  const transitionStartRef = useRef<number | null>(null);

  const { viewport } = useThree();
  const count = 7000;
  const glowTexture = useMemo(() => createProtonGlowTexture(), []);

  const { initialPos, nameTargetPos, portfolioTargetPos, explodeVel, randomSeeds, colors } =
    useMemo(() => {
      const initial = new Float32Array(count * 3);
      const nameTarget = sampleNameParticles(count);
      const portfolioTarget = samplePortfolioBuildParticles(count);
      const vel = new Float32Array(count * 3);
      const seeds = new Float32Array(count * 3);
      const cols = new Float32Array(count * 3);

      const colorBright = new THREE.Color("#7CFF4D");
      const colorDeep = new THREE.Color("#00C853");
      const colorCore = new THREE.Color("#F0FFE5");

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
        const c = mix > 0.85 ? colorCore : colorDeep.clone().lerp(colorBright, Math.random());
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      }

      return {
        initialPos: initial,
        nameTargetPos: nameTarget,
        portfolioTargetPos: portfolioTarget,
        explodeVel: vel,
        randomSeeds: seeds,
        colors: cols,
      };
    }, []);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(initialPos), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [initialPos, colors]);

  useFrame(({ clock, pointer }) => {
    if (!pointsRef.current) return;

    const now = clock.getElapsedTime();
    if (startTimeRef.current === null) {
      startTimeRef.current = now;
      prevPointerRef.current.copy(pointer);
    }

    const elapsed = now - startTimeRef.current;
    const responsiveScale = Math.min(1, viewport.width / 7.8);
    pointsRef.current.scale.setScalar(responsiveScale);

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

    const cursorX = (pointer.x * viewport.width) / 2 / responsiveScale;
    const cursorY = (pointer.y * viewport.height) / 2 / responsiveScale;

    if (isNameFormed && !transitionActiveRef.current) {
      const pointerDelta = pointer.distanceTo(prevPointerRef.current);
      const isOverName = Math.abs(cursorX) < 3.2 && Math.abs(cursorY) < 1.5;

      if (isOverName && pointerDelta > 0.002) {
        hoverChargeRef.current += pointerDelta * 0.95;
      }

      if (hoverChargeRef.current >= 1 || forceExplode) {
        transitionActiveRef.current = true;
        transitionStartRef.current = now;
      }
    }
    prevPointerRef.current.copy(pointer);

    let tElapsed = 0;
    let burstArc = 0;
    let buildProgress = 0;
    let fadeOutProgress = 0;

    if (transitionActiveRef.current && transitionStartRef.current !== null) {
      tElapsed = now - transitionStartRef.current;

      const rawBurst = Math.min(tElapsed / 2.3, 1);
      burstArc = Math.sin(rawBurst * Math.PI) * (1 - rawBurst * 0.45);

      if (tElapsed > 0.75) {
        const rawBuild = Math.min((tElapsed - 0.75) / 2.4, 1);
        buildProgress =
          rawBuild < 0.5
            ? 4 * rawBuild * rawBuild * rawBuild
            : 1 - Math.pow(-2 * rawBuild + 2, 3) / 2;
      }

      if (tElapsed >= 2.85 && !revealStartedRef.current) {
        revealStartedRef.current = true;
        onStartReveal();
      }

      if (tElapsed > 3.0) {
        fadeOutProgress = Math.min((tElapsed - 3.0) / 0.8, 1);
      }
    }

    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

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
        nameMorph * (1 - buildProgress) * 0.014 * Math.sin(elapsed * 4.5 + phase);

      let nx = sx + (nameTargetPos[ix] - sx) * nameMorph + aliveJitter;
      let ny = sy + (nameTargetPos[iy] - sy) * nameMorph + aliveJitter;
      let nz = sz + (nameTargetPos[iz] - sz) * nameMorph;

      if (nameMorph > 0.85 && !transitionActiveRef.current) {
        const dx = nx - cursorX;
        const dy = ny - cursorY;
        const dist = Math.hypot(dx, dy);
        const repelRadius = 1.05;

        if (dist < repelRadius && dist > 0.001) {
          const force =
            Math.pow((repelRadius - dist) / repelRadius, 2) *
            (0.45 + hoverChargeRef.current * 0.65);
          nx += (dx / dist) * force;
          ny += (dy / dist) * force;
          nz += force * 0.85;
        }
      }

      if (transitionActiveRef.current) {
        const explodedX = nx + explodeVel[ix] * burstArc * 0.65;
        const explodedY = ny + explodeVel[iy] * burstArc * 0.65;
        const explodedZ = nz + explodeVel[iz] * burstArc * 0.65;

        arr[ix] = explodedX + (portfolioTargetPos[ix] - explodedX) * buildProgress;
        arr[iy] = explodedY + (portfolioTargetPos[iy] - explodedY) * buildProgress;
        arr[iz] = explodedZ + (portfolioTargetPos[iz] - explodedZ) * buildProgress;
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
        (pointer.x * 0.25 - pointsRef.current.rotation.y) * 0.08;
      pointsRef.current.rotation.x +=
        (-pointer.y * 0.16 - pointsRef.current.rotation.x) * 0.08;
    } else {
      pointsRef.current.rotation.y *= 1 - buildProgress;
      pointsRef.current.rotation.x *= 1 - buildProgress;
    }

    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = 1 - fadeOutProgress;

    if (tElapsed >= 3.8 && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.072}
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

// Generate upright typography texture matching the luminous proton palette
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
    ctx.fillStyle = "#F0FFE5";
    ctx.fillText("PORTFOLIO", 0, baselineOffset);
  } else {
    ctx.lineWidth = 8;
    ctx.lineJoin = "miter";
    ctx.strokeStyle = "#7CFF4D";
    ctx.strokeText("PORTFOLIO", 0, baselineOffset);
  }

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 16;
  return texture;
}

// Build a 4-sided box whose faces & sharp 90-deg edges twist like a helical spring along X
function createSpringTwistedBoxGeometry() {
  const length = 8.4;
  const size = 1.06;
  const geo = new THREE.BoxGeometry(length, size, size, 128, 6, 6);

  const pos = geo.attributes.position;
  const totalTwist = 1.45;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const t = x / length;
    const angle = t * totalTwist;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    pos.setY(i, y * cosA - z * sinA);
    pos.setZ(i, y * sinA + z * cosA);
  }

  geo.computeVertexNormals();
  return geo;
}

function RollingTwistedBox() {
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

  useFrame((_, delta) => {
    if (rollRef.current) {
      rollRef.current.rotation.x += delta * 0.85;
    }
  });

  return (
    <group>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[2.02, 3.8, 0.08]} />
        <meshBasicMaterial color="#0A5C2B" />
      </mesh>

      <group ref={rollRef} rotation={[0.45, 0, 0]}>
        <mesh geometry={boxGeometry} material={materials} />
      </group>
    </group>
  );
}

const CARDS = [
  { id: 1, title: "Project 01", tag: "Web App", bg: "#081C10", text: "#F0FFE5", rotate: -18, y: 45 },
  { id: 2, title: "UI / UX", tag: "Design System", bg: "#00C853", text: "#031208", rotate: -9, y: 15 },
  { id: 3, title: "ABOUT ME", tag: "Full-Stack Dev", bg: "#0D2B19", text: "#7CFF4D", rotate: 0, y: 0 },
  { id: 4, title: "Project 02", tag: "3D Interactive", bg: "#F0FFE5", text: "#04140A", rotate: 9, y: 15 },
  { id: 5, title: "Project 03", tag: "Mobile App", bg: "#06170D", text: "#F0FFE5", rotate: 18, y: 45 },
];

export default function PortfolioPage() {
  const [introDone, setIntroDone] = useState(false);
  const [revealPortfolio, setRevealPortfolio] = useState(false);
  const [readyToExplode, setReadyToExplode] = useState(false);
  const [forceExplode, setForceExplode] = useState(false);
  const [selectedCard, setSelectedCard] = useState<(typeof CARDS)[0] | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);

  // Global normalized cursor position for ambient background particles
  const globalMouseRef = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      globalMouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      globalMouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
      globalMouseRef.current.active = true;
    };

    const handlePointerLeave = () => {
      globalMouseRef.current.active = false;
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  const scrollToCards = () => {
    const el = document.getElementById("projects-section");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {/* 3D PROTON MORPH -> EXPLODE -> SLOW-MOTION BUILD PORTFOLIO OVERLAY */}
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
                : "radial-gradient(circle at 50% 45%, #092615 0%, #030D07 100%)",
            }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden cursor-crosshair transition-colors duration-700"
          >
            <div className="w-full h-full">
              <Canvas camera={{ position: [0, 0, 6.2], fov: 36 }} dpr={[1, 2]}>
                <ProtonMorphTransition
                  onReadyToExplode={() => setReadyToExplode(true)}
                  forceExplode={forceExplode}
                  onStartReveal={() => setRevealPortfolio(true)}
                  onComplete={() => setIntroDone(true)}
                />
              </Canvas>
            </div>

            {!revealPortfolio && (
              <div className="absolute bottom-8 inset-x-0 flex flex-col items-center gap-3 pointer-events-auto">
                <p className="text-[11px] font-mono uppercase tracking-[0.32em] text-[#7CFF4D]/90 animate-pulse text-center px-4">
                  {readyToExplode
                    ? "Move Cursor Across Name to Build Portfolio"
                    : "Assembling Identity..."}
                </p>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setRevealPortfolio(true);
                    setIntroDone(true);
                  }}
                  className="text-[10px] font-mono uppercase tracking-widest text-[#F0FFE5]/45 hover:text-[#7CFF4D] transition cursor-pointer"
                >
                  Skip →
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN PORTFOLIO PAGE MATCHING THE LUMINOUS PROTON PALETTE */}
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: revealPortfolio ? 1 : 0 }}
        transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
        style={{
          background: "radial-gradient(circle at 50% 45%, #092615 0%, #030D07 100%)",
        }}
        className="relative w-full bg-[#041009] text-[#F0FFE5] select-none overflow-x-hidden"
      >
        {/* FIXED FULL-SCREEN AMBIENT INTERACTIVE PARTICLES (Free Space Background) */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <Canvas camera={{ position: [0, 0, 6.2], fov: 36 }} dpr={[1, 2]}>
            <AmbientInteractiveParticles mouseRef={globalMouseRef} />
          </Canvas>
        </div>

        {/* SECTION 1: FULL-SCREEN HERO WITH ROLLING TWISTED BOX */}
        <section className="relative z-10 h-screen w-full flex flex-col justify-between px-6 py-8 md:px-12 md:py-10 overflow-hidden">
          <div className="pointer-events-none absolute inset-0 grid grid-cols-4 grid-rows-3 p-8 md:p-12 opacity-40 text-xs font-mono text-[#7CFF4D]">
            <span>+</span><span className="text-center">+</span><span className="text-center">+</span><span className="text-right">+</span>
            <span>+</span><span className="text-center">+</span><span className="text-center">+</span><span className="text-right">+</span>
            <span className="self-end">+</span><span className="self-end text-center">+</span><span className="self-end text-center">+</span><span className="self-end text-right">+</span>
          </div>

          <header className="relative z-10 flex items-start justify-between pt-1">
            <div className="text-lg md:text-2xl font-black tracking-tight leading-none uppercase text-[#F0FFE5]">
              WELCOME <br /> TO MY
            </div>
            <button
              onClick={scrollToCards}
              aria-label="Scroll to projects"
              className="h-11 w-11 rounded-full border-2 border-[#7CFF4D] text-[#7CFF4D] flex items-center justify-center font-bold hover:bg-[#7CFF4D] hover:text-[#030D07] transition cursor-pointer"
            >
              ◉
            </button>
          </header>

          <div className="relative z-10 w-full flex-1 flex flex-col items-center justify-center">
            <div className="pointer-events-none absolute inset-x-2 md:inset-x-8 flex justify-between items-center text-xs text-[#7CFF4D]">
              <span>▶</span>
              <span>◀</span>
            </div>

            <div className="w-full h-[58vh] md:h-[65vh]">
              <Canvas camera={{ position: [0, 0, 6.2], fov: 36 }} dpr={[1, 2]}>
                <RollingTwistedBox />
              </Canvas>
            </div>

            <div className="w-full max-w-6xl flex justify-between text-[11px] md:text-xs font-bold tracking-widest uppercase px-4 -mt-6 text-[#F0FFE5]/90">
              <span>DULASH ANJANA</span>
              <span className="text-[#7CFF4D]">FULL STACK WEB & MOBILE DEVELOPER</span>
            </div>
          </div>

          <div className="relative z-10 flex justify-center">
            <button
              onClick={scrollToCards}
              className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#7CFF4D]/75 hover:text-[#7CFF4D] transition cursor-pointer"
            >
              Scroll Down ↓
            </button>
          </div>
        </section>

        {/* SECTION 2: SCROLL-REVEAL INTERACTIVE CARDS SECTION */}
        <section
          id="projects-section"
          className="relative z-10 min-h-screen w-full flex flex-col items-center justify-center p-6 md:p-12 border-t border-[#7CFF4D]/15"
        >
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-[#7CFF4D] mb-2">
              Selected Works & Profile
            </p>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight uppercase text-[#F0FFE5]">
              Explore My Cards
            </h2>
          </motion.div>

          <div className="flex flex-wrap md:flex-nowrap items-center justify-center gap-4 md:gap-0 md:-space-x-5 max-w-6xl">
            {CARDS.map((card, index) => (
              <motion.div
                key={card.id}
                onClick={() => (card.id === 3 ? setAboutOpen(true) : setSelectedCard(card))}
                initial={{ opacity: 0, y: 120, rotate: 0 }}
                whileInView={{ opacity: 1, y: card.y, rotate: card.rotate }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: card.y - 35, scale: 1.08, zIndex: 50 }}
                transition={{
                  type: "spring",
                  stiffness: 220,
                  damping: 22,
                  delay: index * 0.08,
                }}
                style={{
                  backgroundColor: card.bg,
                  color: card.text,
                }}
                className="w-44 h-60 md:w-56 md:h-80 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.65)] p-6 flex flex-col justify-between cursor-pointer border border-[#7CFF4D]/30"
              >
                <span className="text-[11px] font-mono uppercase opacity-75">{card.tag}</span>
                <h3 className="text-xl md:text-2xl font-black tracking-tight">{card.title}</h3>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 3D Particle Face Modal when ABOUT ME card is clicked */}
        <AboutFaceModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />

        {/* Modal when a project card is clicked */}
        {selectedCard && (
          <div
            onClick={() => setSelectedCard(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#071D10] text-[#F0FFE5] border border-[#7CFF4D]/40 rounded-3xl max-w-md w-full p-8 shadow-2xl"
            >
              <p className="text-xs font-mono uppercase text-[#7CFF4D] mb-1">{selectedCard.tag}</p>
              <h2 className="text-3xl font-black mb-4">{selectedCard.title}</h2>
              <p className="text-sm text-[#F0FFE5]/75 mb-6">
                Add your project description, tech stack, GitHub link, and live demo link here.
              </p>
              <button
                onClick={() => setSelectedCard(null)}
                className="px-5 py-2.5 rounded-full bg-[#7CFF4D] text-[#030D07] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </motion.main>
    </>
  );
}