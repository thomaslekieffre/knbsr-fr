"use client";
import { useSyncExternalStore } from "react";
import { useTr } from "@/i18n";

const subscribe = (cb: () => void) => { window.addEventListener("theme-change", cb); return () => window.removeEventListener("theme-change", cb); };
const read = () => document.documentElement.dataset.theme === "dark";

/** Bascule clair / sombre : mémorisée dans le navigateur, sinon le réglage du système. */
export default function ThemeToggle() {
  const tr = useTr();
  const dark = useSyncExternalStore(subscribe, read, () => false);
  const toggle = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch { /* stockage indisponible */ }
    window.dispatchEvent(new Event("theme-change"));
  };
  return (
    <button type="button" className="btn2 !px-4 !py-2" aria-pressed={dark} onClick={toggle}>
      <span aria-hidden="true">{dark ? "☾ " : "☀ "}</span>{tr("Mode sombre", "Dark mode")}
    </button>
  );
}
