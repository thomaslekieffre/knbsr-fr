"use client";
import { useSyncExternalStore } from "react";
import { useT } from "@/i18n";

const KEY = "kuroba.theme";
const subscribe = (cb: () => void) => {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
};
const getSnapshot = () => document.documentElement.dataset.theme === "dark";

export default function ThemeToggle() {
  const t = useT();
  const dark = useSyncExternalStore(subscribe, getSnapshot, () => false);

  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={t("theme.toggle")}
      title={dark ? t("theme.dark") : t("theme.light")}
      className="h-10 w-10 rounded-lg border border-border bg-surface text-lg hover:bg-surface-2"
    >
      <span aria-hidden>{dark ? "☾" : "☀"}</span>
    </button>
  );
}
