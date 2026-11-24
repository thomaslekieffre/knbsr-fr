"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** false au rendu serveur et à l'hydratation, true ensuite (évite tout écart d'hydratation sans setState dans un effet). */
export const useHydrated = (): boolean => useSyncExternalStore(noop, () => true, () => false);

const subHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
/** Fragment d'URL courant (`#d=…`), "" côté serveur. */
export const useHash = (): string => useSyncExternalStore(subHash, () => window.location.hash, () => "");
