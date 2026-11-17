"use client";

import { motion } from "framer-motion";
import { ArrowRight, Code, Palette, Terminal, Sparkles } from "lucide-react";

const roles = [
  "Full-Stack Developer",
  "UI/UX Designer",
  "Creative Technologist",
  "Problem Solver",
];

export function HeroContent() {
  return (
    <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 pt-32 pb-20">
      {/* Top indicator */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6, ease: "easeOut" }}
        className="mb-12 flex items-center gap-3 glass px-6 py-3 rounded-full border border-white/10 max-w-md"
      >
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-2 h-2 rounded-full bg-accent"
          style={{ boxShadow: "0 0 10px rgba(0, 212, 170, 0.8)" }}
        />
        <span className="text-sm font-medium text-muted-foreground tracking-wide uppercase">
          Now Open for Opportunities
        </span>
        <motion.div
          animate={{ x: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
          className="flex items-center gap-1 text-accent"
        >
          <ArrowRight className="w-4 h-4" />
        </motion.div>
      </motion.div>

      {/* Main headline */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.8, ease: "easeOut" }}
        className="text-center max-w-5xl mx-auto mb-10"
      >
        <h1 className="text-gradient font-bold tracking-tight leading-[1.05] mb-6">
          <span className="block text-5xl sm:text-7xl md:text-8xl lg:text-9xl">
            Crafting Digital
          </span>
          <span className="block text-5xl sm:text-7xl md:text-8xl lg:text-9xl text-gradient-accent">
            Experiences
          </span>
        </h1>

        {/* Rotating role */}
        <motion.div
          className="relative h-16 flex items-center justify-center"
          style={{ perspective: "1000px" }}
        >
          {roles.map((role, i) => (
            <motion.span
              key={role}
              initial={{ opacity: 0, y: 50, rotateX: -90 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, y: -50, rotateX: 90 }}
              transition={{ delay: 0.8 + i * 0.1, duration: 0.5, ease: "easeOut" }}
              className="absolute w-full text-center text-2xl sm:text-3xl md:text-4xl font-medium text-muted-foreground"
            >
              {role}
            </motion.span>
          ))}
        </motion.div>
      </motion.div>

      {/* Description */}
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1, duration: 0.6, ease: "easeOut" }}
        className="text-center max-w-3xl mx-auto mb-16 text-lg sm:text-xl text-muted-foreground leading-relaxed"
      >
        I build performant, accessible, and visually striking web applications.
        From pixel-perfect interfaces to scalable backend architectures —
        turning complex problems into elegant solutions.
      </motion.p>

      {/* CTA Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.6, ease: "easeOut" }}
        className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20"
      >
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          className="group relative px-10 py-4 rounded-full bg-accent text-accent-foreground font-semibold text-lg overflow-hidden transition-all"
          style={{ boxShadow: "0 10px 40px rgba(0, 212, 170, 0.3)" }}
        >
          <span className="relative z-10 flex items-center gap-2">
            View My Work
            <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </span>
          <motion.div
            className="absolute inset-0 bg-white/20 rounded-full"
            initial={{ scaleX: 0 }}
            whileHover={{ scaleX: 1 }}
            transition={{ type: "spring", stiffness: 300 }}
            style={{ transformOrigin: "left center" }}
          />
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          className="group relative px-10 py-4 rounded-full glass-strong text-foreground font-semibold text-lg border border-white/10 transition-all"
        >
          <span className="relative z-10 flex items-center gap-2">
            Get In Touch
            <Sparkles className="w-5 h-5 transition-transform group-hover:rotate-12" />
          </span>
        </motion.button>
      </motion.div>

      {/* Skills/Tech indicators */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.4, duration: 0.6, ease: "easeOut" }}
        className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-4xl"
      >
        {[
          { icon: Code, label: "React / Next.js", color: "#61DAFB" },
          { icon: Palette, label: "Tailwind / Framer", color: "#06B6D4" },
          { icon: Terminal, label: "Node / TypeScript", color: "#3178C6" },
          { icon: Sparkles, label: "Three.js / GSAP", color: "#00D4AA" },
        ].map(({ icon: Icon, label, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.4 + i * 0.1, duration: 0.4, ease: "easeOut" }}
            whileHover={{ scale: 1.05, y: -2 }}
            className="group flex items-center gap-2.5 glass px-4 py-2.5 rounded-xl border border-white/5 transition-all hover:border-accent/30"
          >
            <Icon
              className="w-5 h-5"
              style={{ color, filter: "drop-shadow(0 0 8px currentColor)" }}
            />
            <span className="text-sm font-medium text-foreground whitespace-nowrap">
              {label}
            </span>
          </motion.div>
        ))}
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 0.8 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="flex flex-col items-center gap-2 text-muted-foreground"
        >
          <span className="text-xs tracking-widest uppercase font-medium">Scroll</span>
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19.5 8.25l-7.5 7.5-7.5-7.5"
            />
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
}