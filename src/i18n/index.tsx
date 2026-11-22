"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import fr, { type Dict } from "./fr";
import en from "./en";

export type Lang = "fr" | "en";
const dicts: Record<Lang, Dict> = { fr, en };
const KEY = "kuroba.lang";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: keyof Dict) => string };
const LangContext = createContext<Ctx>({ lang: "fr", setLang: () => {}, t: (k) => fr[k] });

/** FR par défaut ; le choix EN est mémorisé dans localStorage (pas de routage par locale : choix le plus simple). */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === "en" || saved === "fr") setLangState(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {}
  }, []);

  const value = useMemo<Ctx>(
    () => ({ lang, setLang, t: (k) => dicts[lang][k] ?? fr[k] ?? String(k) }),
    [lang, setLang],
  );
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
export const useT = () => useContext(LangContext).t;
export type { Dict };

/** Texte bilingue en ligne pour les contenus propres à une page : tr("français", "english"). */
export function useTr() {
  const { lang } = useLang();
  return useCallback((frText: string, enText: string) => (lang === "fr" ? frText : enText), [lang]);
}
