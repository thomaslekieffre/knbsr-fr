"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Fait entrer un bloc (fondu + montée) quand il arrive à l'écran. Les blocs déjà visibles au chargement ne bougent pas (pas de clignotement). */
export default function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "pre" | "in">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // déjà visible
    const raf = requestAnimationFrame(() => setState("pre"));
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState("in"); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <div ref={ref} className={`${state === "pre" ? "reveal-pre" : state === "in" ? "reveal-in" : ""} ${className}`} style={{ "--d": `${delay}ms` } as CSSProperties}>
      {children}
    </div>
  );
}
