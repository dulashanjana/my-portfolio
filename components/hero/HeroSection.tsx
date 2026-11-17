"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { HeroContent } from "./HeroContent";

// Dynamic import for the 3D canvas to avoid SSR issues
const HeroCanvas = dynamic(
  () => import("@/components/three/HeroCanvas").then((mod) => mod.HeroCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0" style={{
        background: `
          radial-gradient(ellipse at 50% 50%, rgba(0, 212, 170, 0.15) 0%, transparent 70%),
          radial-gradient(ellipse at 20% 20%, rgba(0, 136, 170, 0.1) 0%, transparent 60%),
          radial-gradient(ellipse at 80% 80%, rgba(0, 212, 170, 0.08) 0%, transparent 50%),
          #0a0a0a
        `,
      }} />
    ),
  }
);

export function HeroSection() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  return (
    <section className="relative min-h-screen w-full overflow-hidden" aria-label="Hero section">
      {/* 3D Canvas Background */}
      {!prefersReducedMotion ? (
        <HeroCanvas />
      ) : (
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
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(rgba(0, 212, 170, 0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0, 212, 170, 0.03) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
            animation: 'gridMove 20s linear infinite'
          }} />
          <style jsx global>{`
            @keyframes gridMove {
              0% { transform: translate(0, 0); }
              100% { transform: translate(60px, 60px); }
            }
          `}</style>
        </div>
      )}

      {/* Subtle vignette overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse at center, transparent 40%, rgba(10, 10, 10, 0.8) 100%),
            linear-gradient(180deg, rgba(10, 10, 10, 0.3) 0%, transparent 50%, rgba(10, 10, 10, 0.5) 100%)
          `,
        }}
      />

      {/* Floating accent orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-3xl opacity-10 animate-float" style={{ background: "#00d4aa" }} />
        <div className="absolute top-1/3 right-1/4 w-72 h-72 rounded-full blur-3xl opacity-10 animate-float" style={{ background: "#0088aa", animationDelay: "-2s" }} />
        <div className="absolute bottom-1/4 left-1/3 w-64 h-64 rounded-full blur-3xl opacity-5 animate-float" style={{ background: "#00d4aa", animationDelay: "-4s" }} />
        <div className="absolute bottom-1/3 right-1/3 w-80 h-80 rounded-full blur-3xl opacity-5 animate-float" style={{ background: "#0066aa", animationDelay: "-1s" }} />
      </div>

      {/* Hero Content */}
      <HeroContent />

      {/* Bottom accent line */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 max-w-4xl h-px pointer-events-none" style={{
        background: "linear-gradient(90deg, transparent, rgba(0, 212, 170, 0.5), transparent)"
      }} />
    </section>
  );
}