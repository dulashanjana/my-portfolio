"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState, useEffect, Suspense } from "react";
import * as THREE from "three";

// Floating geometric shapes that respond to mouse
function FloatingShapes({ mouse }: { mouse: THREE.Vector2 }) {
  const groupRef = useRef<THREE.Group>(null);
  const shapesRef = useRef<THREE.Mesh[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!groupRef.current) return;

    const geometries = [
      new THREE.IcosahedronGeometry(0.8, 0),
      new THREE.OctahedronGeometry(1, 0),
      new THREE.TetrahedronGeometry(1.2, 0),
      new THREE.DodecahedronGeometry(0.7, 0),
      new THREE.BoxGeometry(1, 1, 1),
    ];

    const materials = geometries.map((_, i) =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color().setHSL(0.55 + i * 0.05, 0.8, 0.4),
        metalness: 0.3,
        roughness: 0.2,
        transmission: 0.3,
        thickness: 0.5,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        ior: 1.5,
        transparent: true,
        opacity: 0.7,
      })
    );

    const positions: [number, number, number][] = [
      [-4, 2, -3],
      [4, -1, -4],
      [-3, -3, -2],
      [3, 3, -5],
      [0, 0, -6],
    ];

    geometries.forEach((geo, i) => {
      const mesh = new THREE.Mesh(geo, materials[i]);
      const pos = positions[i];
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      mesh.userData = {
        initialPosition: new THREE.Vector3(pos[0], pos[1], pos[2]),
        rotationSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 0.01,
          (Math.random() - 0.5) * 0.01,
          (Math.random() - 0.5) * 0.01
        ),
        floatOffset: Math.random() * Math.PI * 2,
        floatSpeed: 0.5 + Math.random() * 0.5,
      };
      groupRef.current!.add(mesh);
      shapesRef.current.push(mesh);
    });

    setInitialized(true);
  }, []);

  useFrame(() => {
    if (!initialized) return;
    const time = performance.now() * 0.001;

    shapesRef.current.forEach((mesh, i) => {
      const data = mesh.userData;

      // Floating animation
      mesh.position.y = data.initialPosition.y + Math.sin(time * data.floatSpeed + data.floatOffset) * 0.5;
      mesh.position.x = data.initialPosition.x + Math.cos(time * data.floatSpeed * 0.7 + data.floatOffset) * 0.3;

      // Rotation
      mesh.rotation.x += data.rotationSpeed.x;
      mesh.rotation.y += data.rotationSpeed.y;
      mesh.rotation.z += data.rotationSpeed.z;

      // Mouse parallax
      const parallaxStrength = 0.8 + i * 0.15;
      mesh.position.x += (mouse.x - mesh.position.x * 0.1) * parallaxStrength * 0.02;
      mesh.position.y += (-mouse.y - mesh.position.y * 0.1) * parallaxStrength * 0.02;
    });
  });

  return <group ref={groupRef} />;
}

// Particle field background
function ParticleField({ mouse }: { mouse: THREE.Vector2 }) {
  const pointsRef = useRef<THREE.Points>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!pointsRef.current) return;

    const count = 2000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const radius = 5 + Math.random() * 15;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi) - 10;

      sizes[i] = Math.random() * 2 + 0.5;
      velocities[i * 3] = (Math.random() - 0.5) * 0.002;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.002;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.002;

      const hue = 0.5 + (Math.random() - 0.5) * 0.1;
      const color = new THREE.Color().setHSL(hue, 0.8, 0.5 + Math.random() * 0.3);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("velocity", new THREE.BufferAttribute(velocities, 3));

    const material = new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    pointsRef.current.geometry = geometry;
    pointsRef.current.material = material;
    setInitialized(true);
  }, []);

  useFrame(() => {
    if (!initialized || !pointsRef.current) return;
    const positions = pointsRef.current.geometry.attributes.position.array as Float32Array;
    const velocities = pointsRef.current.geometry.attributes.velocity.array as Float32Array;
    const count = positions.length / 3;

    for (let i = 0; i < count; i++) {
      positions[i * 3] += velocities[i * 3];
      positions[i * 3 + 1] += velocities[i * 3 + 1];
      positions[i * 3 + 2] += velocities[i * 3 + 2];

      // Mouse influence
      const dx = positions[i * 3] - mouse.x * 2;
      const dy = positions[i * 3 + 1] + mouse.y * 2;
      const dz = positions[i * 3 + 2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist < 3) {
        const force = (3 - dist) * 0.01;
        positions[i * 3] += dx * force;
        positions[i * 3 + 1] += dy * force;
        positions[i * 3 + 2] += dz * force;
      }

      // Wrap around
      if (positions[i * 3 + 2] > 10) positions[i * 3 + 2] = -20;
      if (positions[i * 3 + 2] < -20) positions[i * 3 + 2] = 10;
      if (Math.abs(positions[i * 3]) > 20) positions[i * 3] *= -0.9;
      if (Math.abs(positions[i * 3 + 1]) > 20) positions[i * 3 + 1] *= -0.9;
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return <points ref={pointsRef} />;
}

// Glowing orb centerpiece
function GlowingOrb({ mouse }: { mouse: THREE.Vector2 }) {
  const orbRef = useRef<THREE.Mesh>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!orbRef.current) return;

    const geometry = new THREE.SphereGeometry(1.5, 64, 64);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x00d4aa,
      metalness: 0,
      roughness: 0,
      transmission: 0.9,
      thickness: 1,
      clearcoat: 1,
      clearcoatRoughness: 0,
      ior: 1.33,
      transparent: true,
      opacity: 0.4,
    });

    orbRef.current.geometry = geometry;
    orbRef.current.material = material;
    setInitialized(true);
  }, []);

  useFrame(() => {
    if (!initialized || !orbRef.current) return;
    const time = performance.now() * 0.001;

    orbRef.current.rotation.y += 0.003;
    orbRef.current.rotation.x += 0.001;

    // Subtle mouse follow
    orbRef.current.position.x += (mouse.x * 0.5 - orbRef.current.position.x) * 0.02;
    orbRef.current.position.y += (-mouse.y * 0.5 - orbRef.current.position.y) * 0.02;

    // Breathing animation
    const scale = 1 + Math.sin(time * 0.8) * 0.05;
    orbRef.current.scale.setScalar(scale);
  });

  // Create ring materials properly
  const ringMaterial1 = new THREE.MeshBasicMaterial({
    color: 0x00d4aa,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const ringMaterial2 = new THREE.MeshBasicMaterial({
    color: 0x00d4aa,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  return (
    <group>
      <mesh ref={orbRef} />
      {/* Outer glow ring */}
      <mesh
        geometry={new THREE.RingGeometry(1.8, 2.2, 64)}
        material={ringMaterial1}
        rotation={[-Math.PI / 2, 0, 0]}
      />
      <mesh
        geometry={new THREE.RingGeometry(2.4, 2.6, 64)}
        material={ringMaterial2}
        rotation={[Math.PI / 2, 0, 0]}
      />
    </group>
  );
}

// Grid floor with glow lines
function GridFloor() {
  const gridRef = useRef<THREE.LineSegments>(null);

  useEffect(() => {
    if (!gridRef.current) return;

    const size = 50;
    const divisions = 50;
    const geometry = new THREE.BufferGeometry();
    const positions: number[] = [];
    const colors: number[] = [];

    const color1 = new THREE.Color(0x00d4aa);
    const color2 = new THREE.Color(0x004433);

    for (let i = -divisions / 2; i <= divisions / 2; i++) {
      const dist = Math.abs(i) / (divisions / 2);
      const c = color1.clone().lerp(color2, dist);

      // Vertical lines
      positions.push(-size / 2, 0, i * (size / divisions), c.r, c.g, c.b);
      positions.push(size / 2, 0, i * (size / divisions), c.r, c.g, c.b);
      // Horizontal lines
      positions.push(i * (size / divisions), 0, -size / 2, c.r, c.g, c.b);
      positions.push(i * (size / divisions), 0, size / 2, c.r, c.g, c.b);
    }

    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
    });

    gridRef.current.geometry = geometry;
    gridRef.current.material = material;
  }, []);

  useFrame(() => {
    if (!gridRef.current) return;
    const time = performance.now() * 0.001;
    gridRef.current.position.y = Math.sin(time * 0.5) * 0.1 - 4;
    const mat = gridRef.current.material as THREE.LineBasicMaterial;
    mat.opacity = 0.2 + Math.sin(time) * 0.1;
  });

  return <lineSegments ref={gridRef} />;
}

// Main Hero Canvas Component
export function HeroCanvas() {
  const mouse = useRef(new THREE.Vector2(0, 0));

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        mouse.current.x = (touch.clientX / window.innerWidth) * 2 - 1;
        mouse.current.y = -(touch.clientY / window.innerHeight) * 2 + 1;
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 50 }}
      style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", zIndex: 0 }}
      gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }}
    >
      <color attach="background" args={["#0a0a0a"]} />
      <fog attach="fog" args={["#0a0a0a", 5, 30]} />

      {/* Lighting */}
      <ambientLight intensity={0.3} color="#ffffff" />
      <directionalLight position={[5, 10, 7]} intensity={1.5} color="#ffffff" />
      <directionalLight position={[-5, 5, -5]} intensity={0.5} color="#00d4aa" />
      <pointLight position={[0, 3, 5]} intensity={2} color="#00d4aa" distance={20} decay={2} />
      <pointLight position={[0, -3, -5]} intensity={1} color="#0088aa" distance={20} decay={2} />

      {/* Scene Objects */}
      <Suspense fallback={null}>
        <GridFloor />
        <ParticleField mouse={mouse.current} />
        <FloatingShapes mouse={mouse.current} />
        <GlowingOrb mouse={mouse.current} />
      </Suspense>
    </Canvas>
  );
}

// Reduced motion / fallback version
export function HeroCanvasFallback() {
  return (
    <div
      className="absolute inset-0"
      style={{
        background: `
          radial-gradient(ellipse at 50% 50%, rgba(0, 212, 170, 0.15) 0%, transparent 70%),
          radial-gradient(ellipse at 20% 20%, rgba(0, 136, 170, 0.1) 0%, transparent 60%),
          radial-gradient(ellipse at 80% 80%, rgba(0, 212, 170, 0.08) 0%, transparent 50%),
          #0a0a0a
        `,
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0, 212, 170, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 212, 170, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
          animation: "gridMove 20s linear infinite",
        }}
      />
      <style jsx global>{`
        @keyframes gridMove {
          0% {
            transform: translate(0, 0);
          }
          100% {
            transform: translate(60px, 60px);
          }
        }
      `}</style>
    </div>
  );
}