"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useInView,
  AnimatePresence,
} from "framer-motion";

// Replace with your free Web3Forms Access Key from https://web3forms.com/
const WEB3FORMS_ACCESS_KEY = "a85ffa96-73cb-44f7-b934-436816b88503";
const CONTACT_EMAIL = "dulashanjana@gmail.com";

export interface ProjectShowcaseItem {
  id: string;
  num: string;
  title: string;
  titleColor?: string;           // 1st part text color (default: "#FFFFFF")
  titleAccent?: string;          // 2nd part text (optional)
  titleAccentColor?: string;     // 2nd part text color (default: "#EF0000")
  noSpaceBetweenTitle?: boolean; // true = join without space (e.g. "EATWELL"), false = space between words
  category: string;
  tagline: string;
  overview: string;
  githubUrl?: string;
  highlights: string[];
  stack: string[];
  liveUrl?: string;
  coverImage: string;
  bgColor: string;
  borderColor: string;
  screenshots: {
    label: string;
    src?: string;
  }[];
}

const PROJECTS_DATA: ProjectShowcaseItem[] = [
  {
    id: "theekshana-motors",
    num: "01",
    // --- TITLE & COLOR CUSTOMIZATION ---
    title: "THEEKSHANA",
    titleColor: "#FFFFFF",       // 1st word color
    titleAccent: "MOTORS",
    titleAccentColor: "#EF0000", // 2nd word color (Red)
    noSpaceBetweenTitle: false,  // Renders as "THEEKSHANA MOTORS"
    // -----------------------------------
    category: "FULL-STACK WEB APPLICATION • AUTOMOTIVE SERVICE & PARTS",
    tagline: "Motorcycle service booking, spare parts catalog, and workshop platform.",
    overview:
      "A full-stack web application built for Theekshana Motors in Maharagama, enabling customers to browse genuine motorcycle spare parts, check live shop status, and book service appointments online while streamlining workshop operations.",
    highlights: [
      "Online service appointment scheduling and real-time shop open/closed status tracking",
      "Searchable motorcycle spare parts catalog with live stock availability and brand filtering",
      "Admin dashboard for managing spare parts inventory, service bookings, and customer records",
    ],
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL"],
    liveUrl: "https://theekshana-motors.vercel.app/",
    githubUrl: "https://github.com/dulashanjana/Theekshana-Motors.git",
    coverImage: "/images/projects/theekshana-motors-cover.png",
    bgColor: "#0D0D0D",
    borderColor: "rgba(255,255,255,0.22)",
    screenshots: [
      { label: "Homepage & Service Booking", src: "/images/projects/theekshana-motors-1.png" },
      { label: "GitHub Repository", src: "/images/projects/theekshana-motors-2.png" },
    ],
  },
  {
    id: "eatwell",
    num: "02",
    // --- TITLE & COLOR CUSTOMIZATION ---
    title: "EAT",
    titleColor: "#1F7A4F",       // 1st part color (Dark Forest Green)
    titleAccent: "WELL",
    titleAccentColor: "#599C41", // 2nd part color (Leaf Green)
    noSpaceBetweenTitle: true,   // Renders as "EATWELL" (no space)
    // -----------------------------------
    category: "WEB APPLICATION • NUTRITION & MEAL PLANNING",
    tagline: "Weekly meal planning and nutrition tracking platform.",
    overview:
      "EatWell is a web application designed for structured weekly meal planning and nutrition tracking, pairing a clean HTML, CSS, and JavaScript frontend with a Java 21 Spring Boot backend and MongoDB Atlas.",
    highlights: [
      "Weekly meal scheduling and nutrition overview workflows",
      "RESTful Java Spring Boot backend integrated with MongoDB Atlas",
      "Responsive frontend deployed for fast browser access",
    ],
    stack: ["HTML", "CSS", "JavaScript", "Java 21", "Spring Boot", "MongoDB Atlas"],
    liveUrl: "https://theeatwell.netlify.app/",
    githubUrl: "https://github.com/dulashanjana/EatWell_healthApp.git",
    coverImage: "/images/projects/eatwell-cover.png",
    bgColor: "#0D0D0D",
    borderColor: "rgba(255,255,255,0.22)",
    screenshots: [
      { label: "Meal Planner Dashboard", src: "/images/projects/eatwell-1.png" },
      { label: "Nutrition & Weekly Schedule", src: "/images/projects/eatwell-2.png" },
    ],
  },
  {
    id: "ridelink",
    num: "03",
    // --- TITLE & COLOR CUSTOMIZATION ---
    title: "RIDELINK",
    titleColor: "#007bff",       // Change hex code to customize 1st part color
    // titleAccent: "SYSTEM",    // Uncomment to add a 2nd colored word
    // titleAccentColor: "#38BDF8", // Uncomment to set 2nd word color
    // noSpaceBetweenTitle: false,  // Set true to join words without space
    // -----------------------------------
    category: "MICROSERVICES • DISTRIBUTED RIDE SYSTEM",
    tagline: "Ride Management microservice with OpenFeign, Swagger & CI/CD.",
    overview:
      "RideLink is a distributed backend architecture built with Java 21 and Spring Boot using MongoDB Atlas, OpenFeign for inter-service calls, Swagger UI for API documentation, and GitHub Actions CI/CD.",
    highlights: [
      "Dedicated Ride Management microservice (ride-service)",
      "Service-to-service communication via Spring Cloud OpenFeign",
      "Automated CI/CD checks with GitHub Actions & Swagger UI specs",
    ],
    stack: ["Java 21", "Spring Boot", "OpenFeign", "MongoDB Atlas", "Swagger", "GitHub Actions"],
    githubUrl: "https://github.com/dulashanjana/RideLink_microservice.git",
    coverImage: "/images/projects/ridelink-cover.png",
    bgColor: "#141414",
    borderColor: "rgba(255,255,255,0.22)",
    screenshots: [
      { label: "Microservice Architecture", src: "/images/projects/ridelink-1.png" },
      { label: "API Endpoints & Swagger", src: "/images/projects/ridelink-2.png" },
    ],
  },
  {
    id: "the-floral",
    num: "04",
    // --- TITLE & COLOR CUSTOMIZATION ---
    title: "THE",
    titleColor: "#FFFFFF",       // "THE" in White
    titleAccent: "FLORAL",
    titleAccentColor: "#F43F5E", // "FLORAL" in Rose
    noSpaceBetweenTitle: false,  // Renders as "THE FLORAL"
    // -----------------------------------
    category: "FRONTEND WEB • FLORAL E-COMMERCE UI",
    tagline: "Interactive floral storefront and custom bouquet builder built with HTML, CSS & JS.",
    overview:
      "The Floral is a responsive frontend e-commerce web application built with HTML, CSS, and vanilla JavaScript, featuring curated floral collections and a multi-step custom bouquet builder with real-time bundle pricing.",
    highlights: [
      "Step-by-step 'Build Your Own Bunch' bouquet customization flow",
      "Dynamic bundle builder with live item selection and total price calculation",
      "Responsive storefront UI deployed on Netlify for fast browser access",
    ],
    stack: ["HTML", "CSS", "JavaScript", "Netlify"],
    liveUrl: "https://the-floral.netlify.app",
    // githubUrl omitted so the GitHub button is hidden
    coverImage: "/images/projects/floral-cover.png",
    bgColor: "#111111",
    borderColor: "rgba(255,255,255,0.22)",
    screenshots: [
      { label: "Storefront Hero & Catalog", src: "/images/projects/floral-1.png" },
      { label: "Custom Bouquet Builder & Bundle View", src: "/images/projects/floral-2.png" },
    ],
  },
 {
    id: "theekshana-motors-billing",
    num: "05",
    // --- TITLE & COLOR CUSTOMIZATION ---
    title: "THEEKSHANA MOTORS",
    titleColor: "#FFFFFF",
    titleAccent: "BILLING",
    titleAccentColor: "#2563EB",
    noSpaceBetweenTitle: false,
    // -----------------------------------
    category: "MOBILE POS & WORKSHOP OPS • ANDROID APP",
    tagline: "Offline-first motorbike workshop billing, job cards, thermal receipts & A4 PDF quotations.",
    overview:
      "A production-ready native Android POS and workshop management app built for Theekshana Motors — streamlining bike job cards, over-the-counter spare parts sales, 80mm Bluetooth thermal receipt printing, A4 WhatsApp PDF quotations, and real-time multi-device cloud sync.",
    highlights: [
      "Job cards, counter sales, credit tracking & smart bike-model parts catalog",
      "80mm ESC/POS Bluetooth thermal printer integration & A4 PDF WhatsApp sharing",
      "Offline-first Firebase Firestore real-time sync with financial report exports",
    ],
    stack: ["Kotlin", "Jetpack Compose", "Firebase Firestore", "Thermal ESC/POS", "Android PDF"],
    githubUrl: "https://github.com/dulashanjana/TheekshanaMotorsBilling",
    coverImage: "/images/projects/garage-cover.png",
    bgColor: "#161616",
    borderColor: "rgba(255,255,255,0.22)",
    screenshots: [
      { label: "App UI & Billing Workflow", src: "/images/projects/garage-1.png" },
      { label: "GitHub Repository", src: "/images/projects/garage-2.png" },
    ],
  },

  /* ============================================================================
     TEMPLATE FOR ADDING A NEW PROJECT CARD (Copy, uncomment & fill details):
     ============================================================================
  {
    id: "new-project-id",
    num: "06",
    // --- TITLE & COLOR CUSTOMIZATION ---
    title: "FIRST PART",          // Main title or 1st part of title
    titleColor: "#FFFFFF",        // Color of 1st part (e.g., "#FFFFFF", "#1F7A4F")
    titleAccent: "SECOND PART",   // Optional 2nd part (remove line if single color)
    titleAccentColor: "#EF0000",  // Color of 2nd part (e.g., "#EF0000", "#599C41")
    noSpaceBetweenTitle: false,   // true = "FIRSTSECOND", false = "FIRST SECOND"
    // -----------------------------------
    category: "CATEGORY • SUB-CATEGORY",
    tagline: "Short 1-line summary shown below the center card.",
    overview: "Detailed project overview shown inside the modal popup.",
    highlights: [
      "Highlight point 01",
      "Highlight point 02",
      "Highlight point 03",
    ],
    stack: ["Tech 1", "Tech 2", "Tech 3"],
    liveUrl: "https://your-live-site.com",
    githubUrl: "https://github.com/dulashanjana/your-repo",
    coverImage: "/images/projects/new-project-cover.png",
    bgColor: "#111111",
    borderColor: "rgba(255,255,255,0.22)",
    screenshots: [
      { label: "Screenshot 01 Label", src: "/images/projects/new-project-1.png" },
      { label: "Screenshot 02 Label", src: "/images/projects/new-project-2.png" },
    ],
  },
  ============================================================================ */
];

/**
- Pure Image Card Texture (No text topics inside the card):
- Cover-fits the project screenshot/banner cleanly into the landscape card.
 */
function createCardTexture(
  project: ProjectShowcaseItem,
  w: number,
  h: number,
  img?: HTMLImageElement | null
): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = Math.max(2, Math.round(w));
  off.height = Math.max(2, Math.round(h));
  const ctx = off.getContext("2d")!;

  // Base dark card fill
  ctx.fillStyle = project.bgColor;
  ctx.fillRect(0, 0, off.width, off.height);

  if (img && img.complete && img.naturalWidth > 0) {
    // Cover-fit image cleanly inside the landscape card
    const scale = Math.max(off.width / img.naturalWidth, off.height / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const offsetX = (off.width - drawW) * 0.5;
    const offsetY = (off.height - drawH) * 0.5;
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } else {
    // Subtle fallback placeholder until image file is added to public/images/projects/
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${Math.round(off.height * 0.05)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(`ADD IMAGE: ${project.coverImage}`, off.width * 0.5, off.height * 0.5);
  }

  // Subtle varnish gloss sheen over the card
  const sheen = ctx.createLinearGradient(0, 0, off.width, off.height);
  sheen.addColorStop(0, "rgba(255,255,255,0.10)");
  sheen.addColorStop(0.45, "rgba(255,255,255,0.0)");
  sheen.addColorStop(1, "rgba(0,0,0,0.16)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, off.width, off.height);

  // Crisp 1.5px border
  ctx.strokeStyle = project.borderColor;
  ctx.lineWidth = Math.max(2, off.width * 0.0025);
  ctx.strokeRect(1, 1, off.width - 2, off.height - 2);

  return off;
}

function getSnakePathY(nx: number, height: number): number {
  const u = (nx - 0.5) * 2;
  const absU = Math.abs(u);

  const deadzone = 0.44;
  if (absU <= deadzone) return 0;

  const t = (absU - deadzone) / (1 - deadzone);
  const steepBend = Math.pow(t, 1.45);
  return -steepBend * Math.sign(u) * height * 0.42;
}

function ScreenshotTile({
  shot,
  index,
}: {
  shot: { label: string; src?: string };
  index: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(shot.src) && !imgFailed;

  return (
    <div className="rounded-2xl border border-white/15 bg-[#0A0A0A] overflow-hidden flex flex-col">
      <div className="relative aspect-[16/10] w-full bg-[#111111] flex items-center justify-center overflow-hidden">
        {showImage ? (
          <img
            src={shot.src}
            alt={shot.label}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full p-5 flex flex-col justify-between bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.08),transparent_70%)]">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-neutral-500">
              <span>SCREENSHOT 0{index + 1}</span>
              <span>PREVIEW SLOT</span>
            </div>
            <div className="text-center my-auto">
              <p className="text-xs font-mono uppercase tracking-[0.22em] text-neutral-300 mb-1">
                {shot.label}
              </p>
              <p className="text-[11px] font-mono text-neutral-500">
                Add image at <span className="text-neutral-300">{shot.src}</span>
              </p>
            </div>
            <div className="h-1 w-16 mx-auto rounded-full bg-white/15" />
          </div>
        )}
      </div>
      <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between">
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-300">
          {shot.label}
        </span>
        <span className="text-[10px] font-mono text-neutral-500">0{index + 1}</span>
      </div>
    </div>
  );
}

/**
- Smooth Magnetic Cursor Wave Heading ("LET'S TALK")
- Each character smoothly lifts, scales, and tilts like a fluid wave as the cursor glides over it.
 */
function InteractiveWaveHeading({ text }: { text: string }) {
  const containerRef = useRef<HTMLHeadingElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  useEffect(() => {
    let animId: number;
    const states = Array.from({ length: text.length }, () => ({
      y: 0,
      scaleY: 1,
      scaleX: 1,
      rotate: 0,
    }));

    const animate = () => {
      const { x: mx, y: my, active } = pointerRef.current;

      for (let i = 0; i < text.length; i++) {
        const el = letterRefs.current[i];
        if (!el || text[i] === " ") continue;

        let targetY = 0;
        let targetScaleY = 1;
        let targetScaleX = 1;
        let targetRotate = 0;

        if (active) {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;

          const dx = mx - cx;
          const dy = my - cy;
          const dist = Math.hypot(dx, dy);
          const radius = Math.max(150, rect.width * 2.2);

          if (dist < radius) {
            // Smooth cosine bell curve so adjacent characters form a continuous wave
            const normalized = dist / radius;
            const influence = Math.cos(normalized * Math.PI * 0.5);
            const smoothWave = influence * influence;

            targetY = -smoothWave * 30;
            targetScaleY = 1 + smoothWave * 0.14;
            targetScaleX = 1 - smoothWave * 0.04;
            targetRotate = Math.max(-7, Math.min(7, (-dx / radius) * 14 * smoothWave));
          }
        }

        // Smooth spring-like damping interpolation
        const s = states[i];
        const ease = 0.14;
        s.y += (targetY - s.y) * ease;
        s.scaleY += (targetScaleY - s.scaleY) * ease;
        s.scaleX += (targetScaleX - s.scaleX) * ease;
        s.rotate += (targetRotate - s.rotate) * ease;

        el.style.transform = `translate3d(0, ${s.y.toFixed(2)}px, 0) scale(${s.scaleX.toFixed(
          4
        )}, ${s.scaleY.toFixed(4)}) rotate(${s.rotate.toFixed(2)}deg)`;
      }

      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [text]);

  return (
    <motion.h2
      ref={containerRef}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={(e) => {
        pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      style={{
        fontFamily: "var(--font-anton), sans-serif",
        fontSize: "clamp(4.2rem, 15.5vw, 15rem)",
      }}
      className="uppercase leading-[0.9] tracking-[0.02em] text-white drop-shadow-[0_12px_40px_rgba(255,255,255,0.12)] mb-8 sm:mb-10 select-none cursor-default inline-flex items-center justify-center py-4"
    >
      {text.split("").map((char, idx) =>
        char === " " ? (
          <span key={idx} className="inline-block w-[0.26em]" />
        ) : (
          <span
            key={idx}
            ref={(el) => {
              letterRefs.current[idx] = el;
            }}
            className="inline-block will-change-transform origin-bottom"
          >
            {char}
          </span>
        )
      )}
    </motion.h2>
  );
}

export default function CurvedProjectsShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const loadedImagesRef = useRef<(HTMLImageElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedProject, setSelectedProject] = useState<ProjectShowcaseItem | null>(null);
  const [isHoveringCenter, setIsHoveringCenter] = useState(false);

  // Contact Modal State
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [submitStatus, setSubmitStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

  const isInView = useInView(stageRef, { once: true, amount: 0.25 });

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 26,
    mass: 0.28,
  });

  const centerCardBoundsRef = useRef<{
    x: number;
    y: number;
    w: number;
    h: number;
    projectIndex: number;
  } | null>(null);

  const renderRibbon = useCallback((progressValue: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.offsetWidth;
    const cssH = canvas.offsetHeight;
    if (!cssW || !cssH) return;

    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    const isMobile = cssW < 640;
    const cardW = isMobile ? cssW * 0.78 : Math.min(cssW * 0.44, 660);
    const cardH = cardW * 0.56;
    const gap = isMobile ? 14 : 22;
    const step = cardW + gap;

    const clampedP = Math.max(0, Math.min(1, (progressValue - 0.06) / 0.88));
    const currentFloatIndex = clampedP * (PROJECTS_DATA.length - 1);
    const nearestIdx = Math.min(
      PROJECTS_DATA.length - 1,
      Math.max(0, Math.round(currentFloatIndex))
    );

    const centerX = cssW * 0.5;
    const baseCenterY = cssH * 0.5;

    const cacheKey = `${Math.round(cardW)}x${Math.round(cardH)}`;
    const anyCanvas = canvas as unknown as {
      _texKey?: string;
      _textures?: HTMLCanvasElement[];
    };
    if (anyCanvas._texKey !== cacheKey || !anyCanvas._textures) {
      anyCanvas._texKey = cacheKey;
      anyCanvas._textures = PROJECTS_DATA.map((proj, i) =>
        createCardTexture(proj, cardW * dpr, cardH * dpr, loadedImagesRef.current[i])
      );
    }

    const textures = anyCanvas._textures;
    const slices = 44;

    PROJECTS_DATA.forEach((_, idx) => {
      const cardCenterX = centerX + (idx - currentFloatIndex) * step;
      const cardLeftX = cardCenterX - cardW * 0.5;
      const cardRightX = cardCenterX + cardW * 0.5;

      if (cardRightX < -120 || cardLeftX > cssW + 120) return;

      const tex = textures[idx];
      const sliceW = cardW / slices;
      const texSliceW = tex.width / slices;

      if (idx === nearestIdx) {
        const yOff = getSnakePathY(cardCenterX / cssW, cssH);
        centerCardBoundsRef.current = {
          x: cardLeftX,
          y: baseCenterY + yOff - cardH * 0.5,
          w: cardW,
          h: cardH,
          projectIndex: idx,
        };
      }

      for (let s = 0; s < slices; s++) {
        const x0 = cardLeftX + s * sliceW;
        const x1 = x0 + sliceW + 0.6;
        const nx0 = x0 / cssW;
        const nx1 = x1 / cssW;

        const waveY0 = getSnakePathY(nx0, cssH);
        const waveY1 = getSnakePathY(nx1, cssH);

        const distFromCenter0 = Math.abs(nx0 - 0.5) * 2;
        const edgeScale0 =
          distFromCenter0 < 0.35 ? 1 : 1 - Math.pow((distFromCenter0 - 0.35) / 0.85, 1.6) * 0.08;

        const h0 = cardH * edgeScale0;
        const topY = baseCenterY + (waveY0 + waveY1) * 0.5 - h0 * 0.5;
        const slope = (waveY1 - waveY0) / (x1 - x0);

        ctx.save();
        ctx.transform(1, slope, 0, 1, x0, topY);
        ctx.drawImage(
          tex,
          s * texSliceW,
          0,
          texSliceW,
          tex.height,
          0,
          0,
          x1 - x0,
          h0
        );

        const wingShade = Math.max(0, (distFromCenter0 - 0.42) * 0.32);
        if (wingShade > 0.01) {
          ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.45, wingShade)})`;
          ctx.fillRect(0, 0, x1 - x0, h0);
        }
        ctx.restore();
      }
    });

    ctx.restore();
  }, []);

  // Preload project card images and redraw ribbon as soon as each image loads
  useEffect(() => {
    PROJECTS_DATA.forEach((proj, idx) => {
      if (!proj.coverImage) return;
      const image = new Image();
      image.src = proj.coverImage;
      image.onload = () => {
        loadedImagesRef.current[idx] = image;
        const canvas = canvasRef.current as unknown as { _texKey?: string } | null;
        if (canvas) canvas._texKey = "";
        renderRibbon(smoothProgress.get());
      };
    });
  }, [renderRibbon, smoothProgress]);

  useEffect(() => {
    renderRibbon(smoothProgress.get());
    const unsubscribe = smoothProgress.on("change", (latest) => {
      renderRibbon(latest);
      const clampedP = Math.max(0, Math.min(1, (latest - 0.06) / 0.88));
      const nearestIdx = Math.min(
        PROJECTS_DATA.length - 1,
        Math.max(0, Math.round(clampedP * (PROJECTS_DATA.length - 1)))
      );
      setActiveIndex(nearestIdx);
    });

    const onResize = () => renderRibbon(smoothProgress.get());
    window.addEventListener("resize", onResize);
    return () => {
      unsubscribe();
      window.removeEventListener("resize", onResize);
    };
  }, [smoothProgress, renderRibbon]);

  // ESC key handler for both Project Modal & Contact Modal
  useEffect(() => {
    if (!selectedProject && !isContactModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedProject(null);
        setIsContactModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedProject, isContactModalOpen]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const bounds = centerCardBoundsRef.current;
    if (!canvas || !bounds) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    if (
      clickX >= bounds.x &&
      clickX <= bounds.x + bounds.w &&
      clickY >= bounds.y &&
      clickY <= bounds.y + bounds.h
    ) {
      setSelectedProject(PROJECTS_DATA[bounds.projectIndex]);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const bounds = centerCardBoundsRef.current;
    if (!canvas || !bounds) return;

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const inside =
      mx >= bounds.x &&
      mx <= bounds.x + bounds.w &&
      my >= bounds.y &&
      my <= bounds.y + bounds.h;
    setIsHoveringCenter(inside);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = CONTACT_EMAIL;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2400);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      return;
    }

    setSubmitStatus("submitting");

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `Portfolio Inquiry from ${contactForm.name}`,
          from_name: contactForm.name,
          name: contactForm.name,
          email: contactForm.email,
          message: contactForm.message,
        }),
      });

      const result = await response.json();
      if (result.success) {
        setSubmitStatus("success");
        setContactForm({ name: "", email: "", message: "" });
      } else {
        setSubmitStatus("error");
      }
    } catch {
      setSubmitStatus("error");
    }
  };

  const focusedProject = PROJECTS_DATA[activeIndex] ?? PROJECTS_DATA[0];

  return (
    <>
      <section
        id="projects-showcase"
        ref={sectionRef}
        className="relative h-[300vh] w-full border-t border-white/15 bg-[#070707] text-white"
      >
        <div
          ref={stageRef}
          className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between py-7 sm:py-10"
        >
          {/* Top Header */}
          <div className="relative z-20 w-full max-w-[1680px] mx-auto px-6 sm:px-12 flex items-center justify-between gap-4">
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.28em] text-neutral-400">
              ● SELECTED BUILDS — SCROLL TO WAVE &amp; CENTER
            </span>
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.24em] text-white/75">
              {focusedProject.num} / 0{PROJECTS_DATA.length} PROJECTS
            </span>
          </div>

          {/* Center Snake-Wave Image Ribbon Stage */}
          <motion.div
            initial={{ opacity: 0, y: 90, scale: 0.94 }}
            animate={
              isInView
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 90, scale: 0.94 }
            }
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full h-[54vh] sm:h-[58vh] my-auto flex items-center justify-center"
          >
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              onMouseMove={handleCanvasMouseMove}
              onMouseLeave={() => setIsHoveringCenter(false)}
              className={`w-full h-full block ${
                isHoveringCenter ? "cursor-pointer" : "cursor-default"
              }`}
            />
          </motion.div>

          {/* Details Below the Centered Landscape Card */}
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 36 }}
            transition={{ duration: 0.75, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 w-full max-w-4xl mx-auto px-6 sm:px-12"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={focusedProject.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-2xl border border-white/15 bg-black/75 backdrop-blur-md px-5 py-4 sm:px-7 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="max-w-2xl">
                  <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-neutral-400 mb-1">
                    {focusedProject.category}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-3 mb-1.5">
                    {/* --- DYNAMIC TWO-TONE PROJECT TITLE (BOTTOM BAR) --- */}
                    <h3
                      style={{ fontFamily: "var(--font-anton), sans-serif" }}
                      className="text-2xl sm:text-3xl uppercase tracking-[0.02em]"
                    >
                      <span style={{ color: focusedProject.titleColor || "#FFFFFF" }}>
                        {focusedProject.title}
                      </span>
                      {focusedProject.titleAccent && (
                        <span style={{ color: focusedProject.titleAccentColor || "#EF0000" }}>
                          {focusedProject.noSpaceBetweenTitle ? "" : " "}
                          {focusedProject.titleAccent}
                        </span>
                      )}
                    </h3>
                    {/* ---------------------------------------------------- */}
                    <span className="text-xs text-neutral-300">{focusedProject.tagline}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {focusedProject.stack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 rounded-full border border-white/15 bg-white/[0.03] text-[10px] font-mono uppercase tracking-[0.14em] text-neutral-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedProject(focusedProject)}
                  className="px-4 py-2.5 rounded-full bg-white text-black text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-[0.2em] hover:bg-neutral-200 transition shrink-0 cursor-pointer self-start sm:self-center"
                >
                  Overview &amp; SS ↗
                </button>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          LET'S TALK FOOTER / CONTACT SECTION
      ========================================================= */}
      <footer
        id="contact"
        className="relative w-full min-h-[82vh] border-t border-white/15 bg-[#0A0A0A] text-white flex flex-col justify-between px-6 py-8 sm:px-12 sm:py-10 overflow-hidden"
      >
        {/* Subtle Radial Glow Behind Giant Headline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(255,255,255,0.07),transparent_62%)]"
        />

        {/* Top Micro-Metadata Row */}
        <div className="relative z-10 w-full max-w-[1680px] mx-auto flex items-center justify-between text-[10px] sm:text-xs font-mono uppercase tracking-[0.26em] text-neutral-400">
          <span>● LET'S BUILD SOMETHING GREAT </span>
          <span className="hidden sm:inline">COLOMBO, SRI LANKA</span>
        </div>

        {/* Center Giant Smooth Wave "LET'S TALK" & Pill Action Buttons */}
        <div className="relative z-10 my-auto flex flex-col items-center justify-center text-center py-12">
          <InteractiveWaveHeading text="LET'S TALK" />

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-4"
          >
            <a
              href="https://github.com/dulashanjana"
              target="_blank"
              rel="noreferrer"
              className="px-6 py-2.5 sm:px-7 sm:py-3 rounded-full border border-white/25 bg-white/[0.04] text-[10px] sm:text-xs font-mono font-bold uppercase tracking-[0.22em] text-white/90 hover:bg-white hover:text-black hover:border-white transition flex items-center gap-2"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
              GITHUB ↗
            </a>

            <a
              href="https://www.linkedin.com/in/dulashanjana/"
              target="_blank"
              rel="noreferrer"
              className="px-6 py-2.5 sm:px-7 sm:py-3 rounded-full border border-white/25 bg-white/[0.04] text-[10px] sm:text-xs font-mono font-bold uppercase tracking-[0.22em] text-white/90 hover:bg-white hover:text-black hover:border-white transition flex items-center gap-2"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
              LINKEDIN ↗
            </a>

            <button
              type="button"
              onClick={() => {
                setSubmitStatus("idle");
                setIsContactModalOpen(true);
              }}
              className="px-7 py-2.5 sm:px-8 sm:py-3 rounded-full bg-white text-black text-[10px] sm:text-xs font-mono font-bold uppercase tracking-[0.22em] hover:bg-neutral-200 transition shadow-[0_0_30px_rgba(255,255,255,0.25)] cursor-pointer"
            >
              CONTACT ME ↗
            </button>
          </motion.div>
        </div>

        {/* Bottom Copyright & Back to Top */}
        <div className="relative z-10 w-full max-w-[1680px] mx-auto pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] font-mono uppercase tracking-[0.22em] text-neutral-500">
          <span>PORTFOLIO • ALL RIGHTS RESERVED © 2026</span>
          <button
            type="button"
            onClick={scrollToTop}
            className="text-neutral-400 hover:text-white transition cursor-pointer"
          >
            BACK TO TOP ↑
          </button>
          <span>BUILT BY DULASH ANJANA</span>
        </div>
      </footer>

      {/* =========================================================
          INTERACTIVE CONTACT MODAL POPUP
      ========================================================= */}
      <AnimatePresence>
        {isContactModalOpen && (
          <motion.div
            key="contact-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setIsContactModalOpen(false)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          >
            <motion.div
              key="contact-modal-card"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-3xl border border-white/20 bg-[#090909] text-white p-6 sm:p-8 shadow-[0_30px_100px_rgba(0,0,0,0.95)] my-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-5 mb-6">
                <div>
                  <p className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.26em] text-neutral-400 mb-1.5">
                    ● DIRECT INQUIRY
                  </p>
                  <h2
                    style={{
                      fontFamily: "var(--font-anton), sans-serif",
                      fontSize: "clamp(2rem, 4vw, 3.1rem)",
                    }}
                    className="uppercase leading-none tracking-[0.02em] text-white"
                  >
                    GET IN TOUCH
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setIsContactModalOpen(false)}
                  aria-label="Close contact form"
                  className="h-9 w-9 rounded-full border border-white/25 text-white flex items-center justify-center text-sm hover:bg-white hover:text-black transition cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* Direct Email + One-Click Copy Bar */}
              <div className="mb-6 rounded-2xl border border-white/15 bg-white/[0.03] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-neutral-500">
                    DIRECT EMAIL
                  </p>
                  <p className="text-xs sm:text-sm font-mono text-neutral-200 mt-0.5">
                    {CONTACT_EMAIL}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={`px-3.5 py-2 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em] transition cursor-pointer flex items-center gap-1.5 ${
                    copiedEmail
                      ? "bg-emerald-500 text-black"
                      : "border border-white/25 bg-black/60 text-white hover:bg-white hover:text-black"
                  }`}
                >
                  {copiedEmail ? (
                    <>
                      <span>✓</span>
                      <span>COPIED</span>
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                      <span>COPY EMAIL</span>
                    </>
                  )}
                </button>
              </div>

              {/* Contact Form */}
              {submitStatus === "success" ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center my-2">
                  <p className="text-xs font-mono uppercase tracking-[0.24em] text-emerald-400 mb-2">
                    ● MESSAGE SENT
                  </p>
                  <p className="text-sm text-neutral-200 mb-5">
                    Thanks for reaching out! Your message has been delivered directly to my inbox.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitStatus("idle")}
                    className="px-5 py-2 rounded-full bg-white text-black text-[11px] font-mono font-bold uppercase tracking-[0.2em] hover:bg-neutral-200 transition cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-[10px] font-mono uppercase tracking-[0.22em] text-neutral-400 mb-1.5"
                    >
                      YOUR NAME *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      placeholder="John Doe"
                      value={contactForm.name}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-black/70 px-4 py-3 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-[10px] font-mono uppercase tracking-[0.22em] text-neutral-400 mb-1.5"
                    >
                      YOUR EMAIL *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-black/70 px-4 py-3 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-[10px] font-mono uppercase tracking-[0.22em] text-neutral-400 mb-1.5"
                    >
                      MESSAGE *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      placeholder="Tell me about your project, internship role, or idea..."
                      value={contactForm.message}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, message: e.target.value }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-black/70 px-4 py-3 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none transition resize-none"
                    />
                  </div>

                  {submitStatus === "error" && (
                    <p className="text-xs font-mono text-red-400">
                      Something went wrong sending your message. Please copy my email above or try again.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500">
                      PRESS ESC TO CLOSE
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setIsContactModalOpen(false)}
                        className="px-4 py-2.5 rounded-full border border-white/25 text-[11px] font-mono uppercase tracking-[0.2em] text-white hover:bg-white/10 transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submitStatus === "submitting"}
                        className="px-6 py-2.5 rounded-full bg-white text-black text-[11px] font-mono font-bold uppercase tracking-[0.2em] hover:bg-neutral-200 transition disabled:opacity-50 cursor-pointer"
                      >
                        {submitStatus === "submitting" ? "Sending..." : "Send Message ↗"}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Card Click Modal: Project Overview + Screenshots */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            key="project-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          >
            <motion.div
              key="project-detail-card"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-3xl border border-white/20 bg-[#090909] text-white p-6 sm:p-9 shadow-[0_30px_100px_rgba(0,0,0,0.95)] my-auto max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-5 mb-6">
                <div>
                  <p className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.26em] text-neutral-400 mb-1.5">
                    {selectedProject.num} • {selectedProject.category}
                  </p>
                  {/* --- DYNAMIC TWO-TONE PROJECT TITLE (MODAL HEADER) --- */}
                  <h2
                    style={{
                      fontFamily: "var(--font-anton), sans-serif",
                      fontSize: "clamp(2.2rem, 4.5vw, 3.8rem)",
                    }}
                    className="uppercase leading-none tracking-[0.02em]"
                  >
                    <span style={{ color: selectedProject.titleColor || "#FFFFFF" }}>
                      {selectedProject.title}
                    </span>
                    {selectedProject.titleAccent && (
                      <span style={{ color: selectedProject.titleAccentColor || "#EF0000" }}>
                        {selectedProject.noSpaceBetweenTitle ? "" : " "}
                        {selectedProject.titleAccent}
                      </span>
                    )}
                  </h2>
                  {/* ----------------------------------------------------- */}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  aria-label="Close project details"
                  className="h-9 w-9 rounded-full border border-white/25 text-white flex items-center justify-center text-sm hover:bg-white hover:text-black transition cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-7">
                <div className="md:col-span-7">
                  <h3 className="text-[11px] font-mono uppercase tracking-[0.24em] text-neutral-400 mb-2">
                    ● OVERVIEW
                  </h3>
                  <p className="text-xs sm:text-sm md:text-base text-neutral-200 leading-relaxed mb-4">
                    {selectedProject.overview}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedProject.stack.map((tech) => (
                      <span
                        key={tech}
                        className="px-3 py-1 rounded-full border border-white/15 bg-white/[0.03] text-[10px] font-mono uppercase tracking-[0.16em] text-neutral-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-5 rounded-2xl border border-white/10 bg-black/60 p-5">
                  <h3 className="text-[11px] font-mono uppercase tracking-[0.24em] text-neutral-400 mb-3">
                    ● KEY HIGHLIGHTS
                  </h3>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-neutral-300">
                    {selectedProject.highlights.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <span className="text-white/70 mt-0.5">—</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mb-7">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[11px] font-mono uppercase tracking-[0.24em] text-neutral-400">
                    ● SCREENSHOTS &amp; UI PREVIEW
                  </h3>
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500">
                    {selectedProject.screenshots.length} CAPTURES
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedProject.screenshots.map((shot, sIdx) => (
                    <ScreenshotTile key={shot.label} shot={shot} index={sIdx} />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-500">
                  PRESS ESC OR CLICK OUTSIDE TO CLOSE
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {selectedProject.githubUrl && (
                    <a
                      href={selectedProject.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-2.5 rounded-full border border-white/25 bg-white/[0.04] text-white text-[11px] font-mono font-bold uppercase tracking-[0.2em] hover:bg-white/15 transition flex items-center gap-2"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                        />
                      </svg>
                      GitHub ↗
                    </a>
                  )}
                  {selectedProject.liveUrl && (
                    <a
                      href={selectedProject.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-2.5 rounded-full bg-white text-black text-[11px] font-mono font-bold uppercase tracking-[0.2em] hover:bg-neutral-200 transition"
                    >
                      Open Live Site ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedProject(null)}
                    className="px-4 py-2.5 rounded-full border border-white/25 text-[11px] font-mono uppercase tracking-[0.2em] text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}