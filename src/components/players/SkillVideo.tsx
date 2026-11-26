"use client";
import { useEffect, useRef, useState } from "react";
import { useTr } from "@/i18n";

/**
 * Démonstration d'une compétence (clip court, sans son, enregistré dans le jeu).
 * RGAA 13.8 / WCAG 2.2.2 : contenu en mouvement de plus de 5 s => bouton Pause/Lecture visible et accessible au clavier.
 * Joue seule quand elle est visible, sauf si l'utilisateur l'a mise en pause ou demande « réduire les animations ».
 * Alternative textuelle : la description de la compétence (aria-describedby).
 */
export default function SkillVideo({ src, label, describedBy }: { src: string; label: string; describedBy?: string }) {
  const tr = useTr();
  const ref = useRef<HTMLVideoElement>(null);
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(true);      // état réel de la lecture (suit les événements du lecteur)
  const userPaused = useRef(false);               // pause demandée par l'utilisateur : on ne relance plus seul

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setReduced(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || reduced || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !userPaused.current) void v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.4 });
    io.observe(v);
    return () => io.disconnect();
  }, [reduced]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) { userPaused.current = false; void v.play().catch(() => {}); }
    else { userPaused.current = true; v.pause(); }
  };

  return (
    <div className="relative">
      <video
        ref={ref}
        src={src}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={label}
        aria-describedby={describedBy}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        className="aspect-video w-full rounded-lg bg-[#1b1e2b]"
      />
      <button
        type="button"
        onClick={toggle}
        aria-pressed={!paused}
        className="absolute bottom-2 right-2 min-h-11 min-w-11 rounded-full bg-[#12203c]/90 px-3.5 text-sm font-extrabold text-white hover:bg-[#12203c]"
      >
        <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
        <span className="sr-only">{paused ? tr("Lire la démonstration", "Play the demo") : tr("Mettre la démonstration en pause", "Pause the demo")}</span>
      </button>
    </div>
  );
}
