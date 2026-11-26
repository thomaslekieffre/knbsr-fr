"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useTr } from "@/i18n";
import SkillIcon from "./SkillIcon";

type Icon = { slug: string; slot: number; ultimate: boolean };

/** Bouton Pause/Lecture (RGAA 13.8) : contenu en mouvement > 5 s => commande visible, au clavier, avec état annoncé. */
function PlayPause({ video, className }: { video: React.RefObject<HTMLVideoElement | null>; className: string }) {
  const tr = useTr();
  const [paused, setPaused] = useState(true);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const on = () => setPaused(false), off = () => setPaused(true);
    v.addEventListener("play", on); v.addEventListener("pause", off);
    const t = setTimeout(() => setPaused(v.paused), 0);
    return () => { clearTimeout(t); v.removeEventListener("play", on); v.removeEventListener("pause", off); };
  }, [video]);
  return (
    <button
      type="button"
      onClick={() => { const v = video.current; if (v) { if (v.paused) void v.play().catch(() => {}); else v.pause(); } }}
      aria-pressed={!paused}
      className={className}
    >
      <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
      <span className="sr-only">{paused ? tr("Lire la démonstration", "Play the demo") : tr("Mettre la démonstration en pause", "Pause the demo")}</span>
    </button>
  );
}

const BTN = "min-h-11 min-w-11 rounded-full bg-[#12203c]/90 px-3.5 text-sm font-extrabold text-white hover:bg-[#12203c]";

/**
 * Modale « voir en grand » : <dialog> natif (focus piégé, Échap, reste inerte derrière), fond = le site figé et flouté
 * (défilement bloqué), clic en dehors de la carte ou bouton Fermer pour sortir. Le focus revient sur le bouton d'origine.
 */
function SkillModal({ src, name, description, icon, reduced, onClose }: { src: string; name: string; description?: string; icon?: Icon; reduced: boolean; onClose: () => void }) {
  const tr = useTr();
  const id = useId();
  const dlg = useRef<HTMLDialogElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    d.showModal();
    closeBtn.current?.focus();      // le focus arrive sur « Fermer » (premier élément, sortie évidente)
    const html = document.documentElement;
    const prevOverflow = html.style.overflow, prevPad = document.body.style.paddingRight;
    const sb = window.innerWidth - html.clientWidth;               // évite le saut de mise en page quand la barre de défilement disparaît
    html.style.overflow = "hidden";
    if (sb > 0) document.body.style.paddingRight = `${sb}px`;
    return () => { html.style.overflow = prevOverflow; document.body.style.paddingRight = prevPad; if (d.open) d.close(); };
  }, []);

  return (
    <dialog
      ref={dlg}
      aria-labelledby={`${id}-t`}
      aria-describedby={description ? `${id}-d` : undefined}
      onClose={onClose}
      onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }}
      className="skill-dialog"
    >
      <div className="skill-card relative flex w-[min(1040px,94vw)] max-h-[92vh] flex-col gap-4 overflow-y-auto rounded-[22px] border-[5px] border-white bg-[#f4f8ff] p-4 shadow-[0_24px_70px_rgba(8,16,40,.55)] sm:p-6">
        <button
          type="button"
          ref={closeBtn}
          onClick={() => dlg.current?.close()}
          aria-label={tr("Fermer", "Close")}
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#12203c] text-xl font-black text-white hover:bg-[#236fe6]"
        >
          <span aria-hidden="true">✕</span>
        </button>
        <div className="flex items-center gap-3 pr-14">
          {icon && <SkillIcon slug={icon.slug} slot={icon.slot} className="h-14 w-14" ring={icon.ultimate ? "#ffc53d" : "#27b7ff"} />}
          <h2 id={`${id}-t`} className="m-0 text-2xl font-black leading-tight sm:text-3xl">{name}</h2>
        </div>
        <div className="relative">
          <video
            ref={vid}
            src={src}
            muted
            loop
            playsInline
            autoPlay={!reduced}
            aria-label={`${tr("Démonstration", "Demo")} : ${name}`}
            aria-describedby={description ? `${id}-d` : undefined}
            className="aspect-video max-h-[62vh] w-full rounded-xl bg-[#1b1e2b] object-contain"
          />
          <PlayPause video={vid} className={`absolute bottom-3 right-3 ${BTN}`} />
        </div>
        {description && <p id={`${id}-d`} className="m-0 text-base leading-relaxed text-[#33466f]">{description}</p>}
      </div>
    </dialog>
  );
}

/**
 * Démonstration d'une compétence (clip court, sans son, enregistré dans le jeu).
 * Joue seule quand elle est visible, sauf pause demandée ou « réduire les animations » ; bouton Pause/Lecture ;
 * clic sur la vidéo ou bouton « Voir en grand » : modale. Alternative textuelle : la description (aria-describedby).
 */
export default function SkillVideo({ src, label, describedBy, name, description, icon }: { src: string; label: string; describedBy?: string; name: string; description?: string; icon?: Icon }) {
  const tr = useTr();
  const ref = useRef<HTMLVideoElement>(null);
  const [reduced, setReduced] = useState(false);
  const [open, setOpen] = useState(false);
  const userPaused = useRef(false);   // pause demandée par l'utilisateur : on ne relance plus seul
  const autoPause = useRef(false);    // pause déclenchée par nous (hors écran, modale ouverte) : ne compte pas comme une demande
  const opener = useRef<HTMLButtonElement>(null);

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
      if (e.isIntersecting && !userPaused.current && !open) void v.play().catch(() => {});
      else if (!v.paused) { autoPause.current = true; v.pause(); }
    }, { threshold: 0.4 });
    io.observe(v);
    return () => io.disconnect();
  }, [reduced, open]);

  // la pause demandée par l'utilisateur sur la miniature est mémorisée
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const onPause = () => { if (autoPause.current) { autoPause.current = false; return; } userPaused.current = true; };
    const onPlay = () => { userPaused.current = false; };
    v.addEventListener("pause", onPause); v.addEventListener("play", onPlay);
    return () => { v.removeEventListener("pause", onPause); v.removeEventListener("play", onPlay); };
  }, []);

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
        onClick={() => setOpen(true)}
        className="aspect-video w-full cursor-zoom-in rounded-lg bg-[#1b1e2b]"
      />
      <PlayPause video={ref} className={`absolute bottom-2 right-2 ${BTN}`} />
      <button ref={opener} type="button" onClick={() => setOpen(true)} className={`absolute bottom-2 left-2 ${BTN}`}>
        <span aria-hidden="true">⤢</span>
        <span className="sr-only">{tr(`Voir en grand : ${name}`, `View larger: ${name}`)}</span>
      </button>
      {open && <SkillModal src={src} name={name} description={description} icon={icon} reduced={reduced} onClose={() => { setOpen(false); opener.current?.focus(); }} />}
    </div>
  );
}
