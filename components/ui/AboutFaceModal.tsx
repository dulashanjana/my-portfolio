"use client";

import React, { useRef, useMemo, useState, useEffect, Suspense } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { motion, AnimatePresence } from "framer-motion";

useGLTF.preload("/models/face.glb");

function createSharpMonoTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.35, "rgba(240, 240, 240, 0.85)");
  gradient.addColorStop(0.65, "rgba(180, 180, 180, 0.25)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  return new THREE.CanvasTexture(canvas);
}

interface TextElementSnapshot {
  text: string;
  rect: DOMRect;
  font: string;
  fontSize: number;
  lineHeight: number;
  paddingLeft: number;
  paddingTop: number;
  isAccent: boolean;
  letterSpacing: number;
}

function sampleExactDomTextParticles(
  textCount: number,
  snapshots: TextElementSnapshot[],
  viewportWidth: number,
  viewportHeight: number
) {
  const screenW = window.innerWidth;
  const screenH = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(screenW * dpr);
  canvas.height = Math.floor(screenH * dpr);
  const ctx = canvas.getContext("2d")!;

  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, screenW, screenH);
  ctx.textBaseline = "middle";

  snapshots.forEach((item) => {
    ctx.font = item.font;
    ctx.fillStyle = item.isAccent ? "#C8C8C8" : "#FFFFFF";
    if ("letterSpacing" in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = item.letterSpacing
        ? `${item.letterSpacing}px`
        : "0px";
    }

    const contentLeft = item.rect.left + item.paddingLeft;
    const contentTop = item.rect.top + item.paddingTop;
    const contentWidth = item.rect.width - item.paddingLeft * 2;

    const words = item.text.split(" ");
    const lines: string[] = [];
    let currentLine = "";

    words.forEach((word) => {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width > contentWidth + 2 && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });
    if (currentLine) lines.push(currentLine);

    const effectiveLineHeight =
      item.lineHeight > 0 ? item.lineHeight : item.rect.height / Math.max(lines.length, 1);

    lines.forEach((line, idx) => {
      const lineCenterY = contentTop + idx * effectiveLineHeight + effectiveLineHeight * 0.52;
      ctx.fillText(line, contentLeft, lineCenterY);
    });
  });

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const sampled: { nx: number; ny: number; isAccent: boolean }[] = [];

  const step = Math.max(2, Math.floor(2 * dpr));
  for (let py = 0; py < canvas.height; py += step) {
    for (let px = 0; px < canvas.width; px += step) {
      const idx = (py * canvas.width + px) * 4;
      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      if (lum > 85) {
        const isAccent = lum < 225;
        sampled.push({
          nx: px / canvas.width - 0.5,
          ny: 0.5 - py / canvas.height,
          isAccent,
        });
      }
    }
  }

  for (let i = sampled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [sampled[i], sampled[j]] = [sampled[j], sampled[i]];
  }

  const targets = new Float32Array(textCount * 3);
  const colors = new Float32Array(textCount * 3);

  const whiteCol = new THREE.Color("#FFFFFF");
  const silverCol = new THREE.Color("#BDBDBD");

  for (let i = 0; i < textCount; i++) {
    const p = sampled[i % Math.max(sampled.length, 1)] || { nx: 0.2, ny: 0, isAccent: false };

    targets[i * 3] = p.nx * viewportWidth + (Math.random() - 0.5) * 0.003;
    targets[i * 3 + 1] = p.ny * viewportHeight + (Math.random() - 0.5) * 0.003;
    targets[i * 3 + 2] = (Math.random() - 0.5) * 0.01;

    const c = p.isAccent ? silverCol : whiteCol;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  return { targets, colors };
}

interface FullScreenParticleSceneProps {
  textSnapshots: TextElementSnapshot[];
  onTextBuilt: () => void;
  dragRotationRef: React.MutableRefObject<{ yaw: number; pitch: number; isDragging: boolean }>;
  explodeTriggerRef: React.MutableRefObject<number>;
}

function FullScreenParticleScene({
  textSnapshots,
  onTextBuilt,
  dragRotationRef,
  explodeTriggerRef,
}: FullScreenParticleSceneProps) {
  const facePointsRef = useRef<THREE.Points>(null);
  const textPointsRef = useRef<THREE.Points>(null);
  const startTimeRef = useRef<number | null>(null);
  const textBuiltNotifiedRef = useRef(false);

  const lastHandledTriggerRef = useRef(0);
  const explosionStartTimeRef = useRef<number | null>(null);

  const { scene } = useGLTF("/models/face.glb");
  const { pointer, viewport } = useThree();

  const faceCount = 175000;
  const textCount = 34000;
  const glowTexture = useMemo(() => createSharpMonoTexture(), []);

  useEffect(() => {
    return () => {
      glowTexture.dispose();
    };
  }, [glowTexture]);

  const isMobile = viewport.width < 5.2;
  const faceCenterX = isMobile ? 0 : -viewport.width * 0.24;

  const faceData = useMemo(() => {
    const initial = new Float32Array(faceCount * 3);
    const target = new Float32Array(faceCount * 3);
    const explodeDir = new Float32Array(faceCount * 3);
    const seeds = new Float32Array(faceCount * 3);
    const cols = new Float32Array(faceCount * 3);

    const colorShadow = new THREE.Color("#525252");
    const colorMid = new THREE.Color("#A3A3A3");
    const colorHighlight = new THREE.Color("#E5E5E5");
    const colorSpecular = new THREE.Color("#FFFFFF");

    const keyLightDir = new THREE.Vector3(0.45, 0.55, 0.85).normalize();
    const rimLightDir = new THREE.Vector3(-0.7, 0.3, -0.5).normalize();

    const meshes: THREE.Mesh[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry && mesh.geometry.attributes.position) {
          meshes.push(mesh);
        }
      }
    });

    const box = new THREE.Box3();
    const clonedGeometries: THREE.BufferGeometry[] = [];

    meshes.forEach((m) => {
      const geom = m.geometry.clone();
      geom.applyMatrix4(m.matrixWorld);
      if (!geom.attributes.normal) {
        geom.computeVertexNormals();
      }
      geom.computeBoundingBox();
      if (geom.boundingBox) box.union(geom.boundingBox);
      clonedGeometries.push(geom);
    });

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;

    const desiredHeight = isMobile ? viewport.height * 0.44 : viewport.height * 0.84;
    const normalizeScale = desiredHeight / maxDim;
    const verticalOffset = isMobile ? viewport.height * 0.22 : -viewport.height * 0.02;

    const rawVertices: { pos: THREE.Vector3; normal: THREE.Vector3 }[] = [];
    clonedGeometries.forEach((geom) => {
      const posAttr = geom.attributes.position;
      const normAttr = geom.attributes.normal;
      for (let v = 0; v < posAttr.count; v++) {
        rawVertices.push({
          pos: new THREE.Vector3().fromBufferAttribute(posAttr, v),
          normal: normAttr
            ? new THREE.Vector3().fromBufferAttribute(normAttr, v).normalize()
            : new THREE.Vector3(0, 0, 1),
        });
      }
    });

    const tempPos = new THREE.Vector3();
    const tempNormal = new THREE.Vector3();

    if (clonedGeometries.length > 0) {
      const samplers = clonedGeometries.map((geom) => {
        const tempMesh = new THREE.Mesh(geom);
        return new MeshSurfaceSampler(tempMesh).build();
      });

      const vertexShare = Math.min(Math.floor(faceCount * 0.35), rawVertices.length);

      for (let i = 0; i < faceCount; i++) {
        if (i < vertexShare && rawVertices.length > 0) {
          const idx = Math.floor((i / vertexShare) * rawVertices.length);
          tempPos.copy(rawVertices[idx].pos);
          tempNormal.copy(rawVertices[idx].normal);
        } else {
          const sampler = samplers[i % samplers.length];
          sampler.sample(tempPos, tempNormal);
        }

        const nx = (tempPos.x - center.x) * normalizeScale;
        const ny = (tempPos.y - center.y) * normalizeScale;
        const nz = (tempPos.z - center.z) * normalizeScale;

        target[i * 3] = nx;
        target[i * 3 + 1] = ny;
        target[i * 3 + 2] = nz;

        const radialLen = Math.hypot(nx, ny, nz) || 1;
        const blastSpeed = 2.4 + Math.random() * 4.2;
        explodeDir[i * 3] =
          ((nx / radialLen) * 0.65 + tempNormal.x * 0.45 + (Math.random() - 0.5) * 1.2) *
          blastSpeed;
        explodeDir[i * 3 + 1] =
          ((ny / radialLen) * 0.65 + tempNormal.y * 0.45 + (Math.random() - 0.5) * 1.2) *
          blastSpeed;
        explodeDir[i * 3 + 2] =
          ((nz / radialLen) * 0.65 + tempNormal.z * 0.45 + (Math.random() - 0.5) * 1.4) *
          blastSpeed;

        const keyDiffuse = Math.max(0, tempNormal.dot(keyLightDir));
        const rimDiffuse = Math.max(0, tempNormal.dot(rimLightDir)) * 0.55;
        const depthBoost = THREE.MathUtils.clamp((nz + 1.0) * 0.25, 0, 0.35);
        const shade = THREE.MathUtils.clamp(keyDiffuse * 0.75 + rimDiffuse + depthBoost, 0, 1);

        const c = new THREE.Color();
        if (shade < 0.35) {
          c.copy(colorShadow).lerp(colorMid, shade / 0.35);
        } else if (shade < 0.78) {
          c.copy(colorMid).lerp(colorHighlight, (shade - 0.35) / 0.43);
        } else {
          c.copy(colorHighlight).lerp(colorSpecular, (shade - 0.78) / 0.22);
        }

        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      }
    }

    for (let i = 0; i < faceCount; i++) {
      initial[i * 3] = (Math.random() - 0.5) * viewport.width * 1.45 - faceCenterX;
      initial[i * 3 + 1] = (Math.random() - 0.5) * viewport.height * 1.45 - verticalOffset;
      initial[i * 3 + 2] = (Math.random() - 0.5) * 4.5;

      seeds[i * 3] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 1] = 0.6 + Math.random() * 1.2;
      seeds[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }

    return {
      initialPos: initial,
      targetPos: target,
      explodeDir,
      randomSeeds: seeds,
      colors: cols,
      faceCenterY: verticalOffset,
    };
  }, [scene, viewport.width, viewport.height, isMobile, faceCenterX]);

  const textData = useMemo(() => {
    const initial = new Float32Array(textCount * 3);
    const seeds = new Float32Array(textCount * 3);
    const { targets, colors } = sampleExactDomTextParticles(
      textCount,
      textSnapshots,
      viewport.width,
      viewport.height
    );

    for (let i = 0; i < textCount; i++) {
      initial[i * 3] = (Math.random() - 0.5) * viewport.width * 1.45;
      initial[i * 3 + 1] = (Math.random() - 0.5) * viewport.height * 1.45;
      initial[i * 3 + 2] = (Math.random() - 0.5) * 4.5;

      seeds[i * 3] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 1] = 0.7 + Math.random() * 1.2;
      seeds[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }

    return { initialPos: initial, targetPos: targets, randomSeeds: seeds, colors };
  }, [textSnapshots, viewport.width, viewport.height]);

  const faceGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(faceData.initialPos), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(faceData.colors, 3));
    return geo;
  }, [faceData]);

  const textGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(textData.initialPos), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(textData.colors, 3));
    return geo;
  }, [textData]);

  useEffect(() => {
    return () => {
      faceGeometry.dispose();
      textGeometry.dispose();
    };
  }, [faceGeometry, textGeometry]);

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime();
    if (startTimeRef.current === null) {
      startTimeRef.current = now;
    }

    const elapsed = now - startTimeRef.current;

    const rawMorph = Math.min(elapsed / 1.75, 1);
    const morph =
      rawMorph < 0.5
        ? 4 * rawMorph * rawMorph * rawMorph
        : 1 - Math.pow(-2 * rawMorph + 2, 3) / 2;

    if (elapsed >= 1.72 && !textBuiltNotifiedRef.current) {
      textBuiltNotifiedRef.current = true;
      onTextBuilt();
    }

    if (explodeTriggerRef.current !== lastHandledTriggerRef.current && morph > 0.75) {
      lastHandledTriggerRef.current = explodeTriggerRef.current;
      explosionStartTimeRef.current = now;
    }

    let blastEnvelope = 0;
    let vortexSpin = 0;
    if (explosionStartTimeRef.current !== null) {
      const eTime = now - explosionStartTimeRef.current;
      const totalDuration = 3.6;
      if (eTime < totalDuration) {
        const t = eTime / totalDuration;
        const smoothWave = Math.sin(Math.pow(t, 0.72) * Math.PI);
        blastEnvelope = Math.max(0, smoothWave * 0.42);
        vortexSpin = blastEnvelope * 1.1;
      } else {
        explosionStartTimeRef.current = null;
      }
    }

    const cursorX = (pointer.x * viewport.width) / 2;
    const cursorY = (pointer.y * viewport.height) / 2;

    if (facePointsRef.current) {
      const posAttr = facePointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;

      const localCursorX = cursorX - faceCenterX;
      const localCursorY = cursorY - faceData.faceCenterY;

      for (let i = 0; i < faceCount; i++) {
        const ix = i * 3;
        const iy = i * 3 + 1;
        const iz = i * 3 + 2;

        const phase = faceData.randomSeeds[ix];
        const speed = faceData.randomSeeds[iy];

        const swirlAngle = elapsed * speed * 1.5 + phase;
        const swirlAmp = (1 - morph) * 0.65;

        const sx =
          faceData.initialPos[ix] * Math.cos(swirlAngle * 0.25) -
          faceData.initialPos[iz] * Math.sin(swirlAngle * 0.25) +
          Math.sin(swirlAngle) * swirlAmp;
        const sy = faceData.initialPos[iy] + Math.cos(swirlAngle) * swirlAmp;
        const sz =
          faceData.initialPos[ix] * Math.sin(swirlAngle * 0.25) +
          faceData.initialPos[iz] * Math.cos(swirlAngle * 0.25);

        const microPulse = morph * 0.002 * Math.sin(elapsed * 3.2 + phase);

        let x = sx + (faceData.targetPos[ix] - sx) * morph + microPulse;
        let y = sy + (faceData.targetPos[iy] - sy) * morph + microPulse;
        let z = sz + (faceData.targetPos[iz] - sz) * morph;

        if (blastEnvelope > 0.0005) {
          const bx = faceData.explodeDir[ix] * blastEnvelope;
          const by = faceData.explodeDir[iy] * blastEnvelope;
          const bz = faceData.explodeDir[iz] * blastEnvelope;

          const angle = vortexSpin * (speed * 0.9) + phase * 0.25;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);

          x += bx * cosA - bz * sinA;
          y += by + Math.sin(angle * 2) * blastEnvelope * 0.25;
          z += bx * sinA + bz * cosA;
        } else if (morph > 0.75 && !dragRotationRef.current.isDragging) {
          const dx = x - localCursorX;
          const dy = y - localCursorY;
          const dist = Math.hypot(dx, dy);
          const repelRadius = 0.55;

          if (dist < repelRadius && dist > 0.001) {
            const force = Math.pow((repelRadius - dist) / repelRadius, 2) * 0.22;
            x += (dx / dist) * force;
            y += (dy / dist) * force;
            z += force * 0.4;
          }
        }

        arr[ix] = x;
        arr[iy] = y;
        arr[iz] = z;
      }

      posAttr.needsUpdate = true;

      const faceMat = facePointsRef.current.material as THREE.PointsMaterial;
      faceMat.size = 0.01 + blastEnvelope * 0.004;

      const sweep180 = Math.sin(elapsed * 0.1) * (Math.PI / 2);
      const targetRotY = sweep180 + dragRotationRef.current.yaw + pointer.x * 0.2;
      const targetRotX = dragRotationRef.current.pitch - pointer.y * 0.15;

      const lerpSpeed = dragRotationRef.current.isDragging ? 0.18 : 0.05;
      facePointsRef.current.rotation.y += (targetRotY - facePointsRef.current.rotation.y) * lerpSpeed;
      facePointsRef.current.rotation.x += (targetRotX - facePointsRef.current.rotation.x) * lerpSpeed;
    }

    if (textPointsRef.current) {
      const mat = textPointsRef.current.material as THREE.PointsMaterial;

      if (elapsed > 2.25) {
        textPointsRef.current.visible = false;
      } else {
        textPointsRef.current.visible = true;
        const fadeOut = elapsed > 1.72 ? Math.min((elapsed - 1.72) / 0.53, 1) : 0;
        mat.opacity = (1 - fadeOut) * 0.95;

        const tPosAttr = textPointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
        const tArr = tPosAttr.array as Float32Array;

        for (let i = 0; i < textCount; i++) {
          const ix = i * 3;
          const iy = i * 3 + 1;
          const iz = i * 3 + 2;

          const phase = textData.randomSeeds[ix];
          const speed = textData.randomSeeds[iy];

          const swirlAngle = elapsed * speed * 1.4 + phase;
          const swirlAmp = (1 - morph) * 0.6;

          const sx = textData.initialPos[ix] + Math.sin(swirlAngle) * swirlAmp;
          const sy = textData.initialPos[iy] + Math.cos(swirlAngle) * swirlAmp;
          const sz = textData.initialPos[iz] + Math.sin(swirlAngle * 0.5) * swirlAmp;

          tArr[ix] = sx + (textData.targetPos[ix] - sx) * morph;
          tArr[iy] = sy + (textData.targetPos[iy] - sy) * morph;
          tArr[iz] = sz + (textData.targetPos[iz] - sz) * morph;
        }

        tPosAttr.needsUpdate = true;
      }
    }
  });

  return (
    <>
      <points
        ref={facePointsRef}
        position={[faceCenterX, faceData.faceCenterY, 0]}
        geometry={faceGeometry}
      >
        <pointsMaterial
          size={0.01}
          map={glowTexture}
          vertexColors
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points ref={textPointsRef} geometry={textGeometry}>
        <pointsMaterial
          size={0.013}
          map={glowTexture}
          vertexColors
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
}

interface AboutFaceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AboutFaceModal({ isOpen, onClose }: AboutFaceModalProps) {
  const [textBuilt, setTextBuilt] = useState(false);
  const [textSnapshots, setTextSnapshots] = useState<TextElementSnapshot[]>([]);

  const dragRotationRef = useRef({ yaw: 0, pitch: 0, isDragging: false });
  const downPointerRef = useRef({ x: 0, y: 0, moved: false });
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const explodeTriggerRef = useRef(0);

  const tagRef = useRef<HTMLParagraphElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const bioRef = useRef<HTMLParagraphElement>(null);
  const skillRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (!isOpen) return;

    const measureDom = () => {
      const elements: { el: HTMLElement | null; isAccent: boolean }[] = [
        { el: tagRef.current, isAccent: true },
        { el: titleRef.current, isAccent: false },
        { el: subtitleRef.current, isAccent: true },
        { el: bioRef.current, isAccent: false },
        ...skillRefs.current.map((el, idx) => ({ el, isAccent: idx % 2 === 0 })),
      ];

      const snaps: TextElementSnapshot[] = [];
      elements.forEach(({ el, isAccent }) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        const letterSpacing = parseFloat(style.letterSpacing) || 0;
        const fontSize = parseFloat(style.fontSize) || 16;
        const lineHeight = parseFloat(style.lineHeight) || 0;
        const paddingLeft = parseFloat(style.paddingLeft) || 0;
        const paddingTop = parseFloat(style.paddingTop) || 0;
        const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

        const renderedText = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();

        snaps.push({
          text: renderedText,
          rect,
          font,
          fontSize,
          lineHeight,
          paddingLeft,
          paddingTop,
          isAccent,
          letterSpacing,
        });
      });

      setTextSnapshots(snaps);
    };

    const raf = requestAnimationFrame(measureDom);
    window.addEventListener("resize", measureDom);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measureDom);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("button")) return;

      dragRotationRef.current.isDragging = true;
      downPointerRef.current = { x: e.clientX, y: e.clientY, moved: false };
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragRotationRef.current.isDragging) return;

      const totalDist = Math.hypot(
        e.clientX - downPointerRef.current.x,
        e.clientY - downPointerRef.current.y
      );
      if (totalDist > 6) {
        downPointerRef.current.moved = true;
      }

      const deltaX = e.clientX - lastPointerRef.current.x;
      const deltaY = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      dragRotationRef.current.yaw += deltaX * 0.008;
      dragRotationRef.current.pitch = THREE.MathUtils.clamp(
        dragRotationRef.current.pitch + deltaY * 0.006,
        -0.85,
        0.85
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (dragRotationRef.current.isDragging && !downPointerRef.current.moved) {
        const isMobileView = window.innerWidth < 768;
        const clickedFaceArea = isMobileView
          ? e.clientY < window.innerHeight * 0.58
          : e.clientX < window.innerWidth * 0.54;

        if (clickedFaceArea) {
          explodeTriggerRef.current += 1;
        }
      }
      dragRotationRef.current.isDragging = false;
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isOpen]);

  return (
    <AnimatePresence
      onExitComplete={() => {
        setTextBuilt(false);
        setTextSnapshots([]);
        dragRotationRef.current = { yaw: 0, pitch: 0, isDragging: false };
      }}
    >
      {isOpen && (
        <motion.div
          key="about-face-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          style={{
            background: "radial-gradient(circle at 35% 50%, #141414 0%, #000000 100%)",
          }}
          className="fixed inset-0 z-50 flex flex-col md:flex-row items-center justify-between overflow-y-auto md:overflow-hidden select-none"
        >
          <button
            onClick={onClose}
            className="fixed top-6 right-6 z-50 px-5 py-2.5 rounded-full border border-white/40 bg-black/80 backdrop-blur-md text-white text-xs font-mono uppercase tracking-widest hover:bg-white hover:text-black transition cursor-pointer"
          >
            Close ✕
          </button>

          {/* Interactive Full-Screen 3D Canvas */}
          <div className="fixed inset-0 w-full h-full cursor-grab active:cursor-grabbing">
            {textSnapshots.length > 0 && (
              <Canvas camera={{ position: [0, 0, 4.4], fov: 42 }} dpr={[1, 2]}>
                <Suspense fallback={null}>
                  <FullScreenParticleScene
                    textSnapshots={textSnapshots}
                    onTextBuilt={() => setTextBuilt(true)}
                    dragRotationRef={dragRotationRef}
                    explodeTriggerRef={explodeTriggerRef}
                  />
                </Suspense>
              </Canvas>
            )}
          </div>

          <div className="w-full md:w-1/2 h-[50vh] md:h-full relative flex items-end justify-center pb-5 pointer-events-none">
            <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/60" />
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: textBuilt ? 1 : 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="relative z-10 w-full md:w-1/2 px-8 py-10 md:px-14 md:py-12 flex flex-col justify-center gap-6"
          >
            <div>
              <p
                ref={tagRef}
                className="text-xs font-mono uppercase tracking-[0.3em] text-neutral-400 mb-2"
              >
                Identity // 03
              </p>
              <h2
                ref={titleRef}
                className="text-4xl md:text-5xl font-black tracking-tight uppercase text-white"
              >
                DULASH ANJANA
              </h2>
              <p ref={subtitleRef} className="text-sm font-mono text-neutral-300 mt-1">
                Full-Stack Web & Mobile Developer
              </p>
            </div>

            <p
              ref={bioRef}
              className="text-sm md:text-base text-neutral-200/85 leading-relaxed max-w-lg"
            >
              Passionate BSc (Hons) in Information Technology undergraduate at SLIIT with hands-on experience in full-stack web and mobile application development. Proficient in building scalable web applications using React.js, Next.js, and Spring Boot, alongside native and cross-platform mobile apps using Kotlin, Flutter, and React Native. Skilled in database modeling (MongoDB, MySQL) and RESTful API development. Focused on delivering efficient, user-centric software solutions while leveraging AI-assisted workflows for rapid development.

            </p>

            <div className="flex flex-wrap gap-2 max-w-lg">
              {[
                "Next.js",
                "React",
                "Three.js",
                "TypeScript",
                "Java Spring Boot",
                "Node.js",
                "Tailwind CSS",
                "MongoDB",
              ].map((skill, idx) => (
                <span
                  key={skill}
                  ref={(el) => {
                    skillRefs.current[idx] = el;
                  }}
                  className="px-3 py-1 rounded-full text-xs font-mono border border-white/25 bg-neutral-900 text-white"
                >
                  {skill}
                </span>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={onClose}
                className="px-6 py-3 rounded-full bg-white text-black text-xs font-black uppercase tracking-wider hover:bg-neutral-200 transition cursor-pointer"
              >
                Back to Portfolio
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}