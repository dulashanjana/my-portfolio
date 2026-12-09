"use client";

import React, { useEffect, useState } from "react";

interface PortfolioIntroProps {
  name?: string;
  finalWord?: string;
  onComplete?: () => void;
}

export default function PortfolioIntro({
  name = "DULASH",
  finalWord = "PORTFOLIO",
  onComplete,
}: PortfolioIntroProps) {
  const [phase, setPhase] = useState<
    "glow-i" | "name-in" | "name-out" | "portfolio-in" | "fade-out" | "done"
  >("glow-i");

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    timers.push(setTimeout(() => setPhase("name-in"), 1350));
    timers.push(setTimeout(() => setPhase("name-out"), 2550));
    timers.push(setTimeout(() => setPhase("portfolio-in"), 3150));
    timers.push(setTimeout(() => setPhase("fade-out"), 4350));
    timers.push(
      setTimeout(() => {
        setPhase("done");
        onComplete?.();
      }, 5050)
    );

    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  if (phase === "done") return null;

  const renderAnimatedWord = (
    word: string,
    state: "in" | "out"
  ) => (
    <div className="flex items-center justify-center gap-1 sm:gap-2 select-none">
      {word.split("").map((char, idx) => {
        const randX = (idx % 2 === 0 ? -1 : 1) * (36 + ((idx * 23) % 64));
        const randY = ((idx % 3) - 1) * 32;
        const randRot = ((idx % 5) - 2) * 8;

        return (
          <span
            key={`${word}-${idx}`}
            style={{
              transitionDelay: `${idx * (state === "in" ? 50 : 30)}ms`,
              transform:
                state === "in"
                  ? "translate(0px, 0px) scale(1) rotate(0deg)"
                  : `translate(${randX}px, ${randY}px) scale(0.82) rotate(${randRot}deg)`,
              opacity: state === "in" ? 1 : 0,
              filter: state === "in" ? "blur(0px)" : "blur(6px)",
            }}
            className="inline-block text-4xl sm:text-6xl md:text-8xl font-extrabold tracking-[0.12em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(210,222,255,0.28)] transition-all duration-500 ease-out"
          >
            {char}
          </span>
        );
      })}
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#050507] overflow-hidden transition-opacity duration-700 ${
        phase === "fade-out" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <style jsx>{`
        @keyframes glowDrop {
          0% {
            opacity: 0;
            transform: translateY(-32vh) scale(0.45);
          }
          60% {
            opacity: 1;
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1.05);
          }
        }
        @keyframes dotLand {
          0% {
            opacity: 0;
            transform: translateY(-22px) scale(0.4);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes stemRise {
          0% {
            opacity: 0.3;
            transform: rotate(-28deg) scaleY(0);
          }
          70% {
            opacity: 1;
            transform: rotate(-10deg) scaleY(1.06);
          }
          100% {
            opacity: 1;
            transform: rotate(0deg) scaleY(1);
          }
        }
        .animate-glow-drop {
          animation: glowDrop 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-dot-land {
          animation: dotLand 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 0.35s both;
        }
        .animate-stem-rise {
          transform-origin: bottom center;
          animation: stemRise 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.5s both;
        }
      `}</style>

      {/* Center Radial Glow */}
      <div
        className="animate-glow-drop pointer-events-none absolute h-[520px] w-[520px] rounded-full blur-md"
        style={{
          background:
            "radial-gradient(circle, rgba(220,228,255,0.24) 0%, rgba(140,160,255,0.08) 38%, rgba(5,5,7,0) 72%)",
        }}
      />

      {/* Step 1: Dot & Stem forming "i" */}
      {phase === "glow-i" && (
        <div className="relative flex flex-col items-center justify-center">
          <div className="animate-dot-land h-4 w-4 rounded-full bg-white shadow-[0_0_24px_rgba(255,255,255,0.9)]" />
          <div className="animate-stem-rise mt-2 h-14 w-3.5 rounded bg-gradient-to-b from-white to-slate-400" />
        </div>
      )}

      {/* Step 2: DULASH letters reveal & scatter */}
      {(phase === "name-in" || phase === "name-out") &&
        renderAnimatedWord(name, phase === "name-in" ? "in" : "out")}

      {/* Step 3: PORTFOLIO reveal */}
      {(phase === "portfolio-in" || phase === "fade-out") &&
        renderAnimatedWord(finalWord, "in")}

      {/* Skip button */}
      <button
        onClick={() => {
          setPhase("done");
          onComplete?.();
        }}
        className="absolute bottom-6 right-6 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs text-slate-300 hover:bg-white/15 transition"
      >
        Skip
      </button>
    </div>
  );
}