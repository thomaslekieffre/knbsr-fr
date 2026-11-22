/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect, useRef, useState } from "react";
import { useT, useTr } from "@/i18n";
import { players } from "@/lib/data";
import { RANK_ORDER } from "@/lib/ranks";
import { extractProfileFromImages, NotImplementedError } from "@/lib/profileImport";
import { useLocalStorage } from "@/lib/useLocalStorage";
import Portrait from "./Portrait";
import { Card, Notice, PageHeader } from "./ui";

type Owned = { slug: string; level?: number; rank?: string };
type Profile = { gameId: string; owned: Owned[] };
const EMPTY: Profile = { gameId: "", owned: [] };
const inputCls = "h-10 rounded-lg border border-border bg-surface px-3 text-sm";
type Preview = { id: string; file: File; url: string };

export default function AccountView() {
  const t = useT();
  const tr = useTr();
  const [profile, setProfile] = useLocalStorage<Profile>("kuroba.account", EMPTY);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [msg, setMsg] = useState("");
  const [drag, setDrag] = useState(false);
  const urls = useRef<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const imgs = [...list].filter((f) => f.type.startsWith("image/")).map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      return { id: `${file.name}-${file.size}-${file.lastModified}-${urls.current.length}`, file, url };
    });
    setPreviews((p) => [...p, ...imgs]);
  }
  const removePreview = (id: string) => setPreviews((p) => p.filter((x) => { if (x.id === id) URL.revokeObjectURL(x.url); return x.id !== id; }));

  async function analyse() {
    try {
      const res = await extractProfileFromImages(previews.map((p) => p.file));
      setProfile({ ...profile, owned: res.players });
    } catch (e) {
      setMsg(e instanceof NotImplementedError
        ? tr("L'extraction automatique n'est pas encore branchée. Tes images n'ont pas quitté ton navigateur : ajoute tes persos à la main ci-dessous.", "Automatic extraction is not wired yet. Your images never left your browser: add your characters by hand below.")
        : tr("Échec de l'analyse.", "Analysis failed."));
    }
  }

  const available = players.filter((p) => !profile.owned.some((o) => o.slug === p.slug));
  const setOwned = (owned: Owned[]) => setProfile({ ...profile, owned });
  const update = (slug: string, patch: Partial<Owned>) => setOwned(profile.owned.map((o) => (o.slug === slug ? { ...o, ...patch } : o)));

  function exportJson() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" }));
    a.download = "kuroba-account.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <PageHeader title={t("nav.account")} lead={tr("Tout reste dans ton navigateur (localStorage). Rien n'est envoyé ni enregistré sur un serveur.", "Everything stays in your browser (localStorage). Nothing is sent to or stored on a server.")} />
      <Notice tone="info" title={tr("Confidentialité", "Privacy")}>
        {tr("L'ID de jeu est une simple étiquette, il n'est vérifié nulle part. Les captures ne sont ni envoyées ni conservées.", "The game ID is a plain label, verified nowhere. Screenshots are neither uploaded nor kept.")}
      </Notice>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <Card>
            <label className="grid gap-1 text-sm font-medium">{tr("ID de jeu (étiquette)", "Game ID (label)")}
              <input value={profile.gameId} maxLength={40} onChange={(e) => setProfile({ ...profile, gameId: e.target.value })} className={inputCls} autoComplete="off" />
            </label>
          </Card>

          <Card>
            <h2 className="font-semibold">{tr("Import par captures d'écran", "Screenshot import")}</h2>
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
              className={`mt-2 rounded-xl border-2 border-dashed p-6 text-center text-sm ${drag ? "border-accent bg-surface-2" : "border-border"}`}
            >
              <p className="text-muted">{tr("Glisse tes captures ici ou", "Drop your screenshots here or")}</p>
              <button type="button" onClick={() => fileRef.current?.click()} className="mt-2 h-10 rounded-lg border border-border bg-surface px-3 font-medium hover:bg-surface-2">{tr("Choisir des images", "Choose images")}</button>
              <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" aria-label={tr("Choisir des images", "Choose images")} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </div>
            {previews.length > 0 && (
              <ul className="mt-3 grid grid-cols-3 gap-2">
                {previews.map((p) => (
                  <li key={p.id} className="relative">
                    <img src={p.url} alt={p.file.name} className="aspect-[9/16] w-full rounded-lg border border-border object-cover" />
                    <button type="button" onClick={() => removePreview(p.id)} aria-label={`${tr("Retirer", "Remove")} ${p.file.name}`} className="absolute right-1 top-1 h-7 w-7 rounded-full bg-surface text-sm font-bold shadow">×</button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" disabled={!previews.length} onClick={analyse} className="mt-3 h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-fg disabled:opacity-50">
              {tr("Analyser (bientôt)", "Analyse (coming soon)")}
            </button>
            <p role="status" className="mt-2 text-sm text-warn">{msg}</p>
          </Card>
        </div>

        <Card>
          <h2 className="font-semibold">{tr("Mes personnages", "My characters")} ({profile.owned.length})</h2>
          <label className="mt-2 grid gap-1 text-sm font-medium">{tr("Ajouter un personnage", "Add a character")}
            <select value="" onChange={(e) => e.target.value && setOwned([...profile.owned, { slug: e.target.value }])} className={inputCls}>
              <option value="">—</option>
              {available.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </label>
          {profile.owned.length === 0 ? <p className="mt-3 text-sm text-muted">{tr("Aucun personnage enregistré.", "No character saved.")}</p> : (
            <ul className="mt-3 grid gap-2">
              {profile.owned.map((o) => {
                const p = players.find((x) => x.slug === o.slug);
                if (!p) return null;
                return (
                  <li key={o.slug} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
                    <Portrait player={p} size={36} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                    <label className="text-xs">{tr("Niv.", "Lv.")}
                      <input type="number" min={1} max={999} value={o.level ?? ""} onChange={(e) => update(o.slug, { level: e.target.value ? Number(e.target.value) : undefined })} className={`${inputCls} ml-1 w-16`} />
                    </label>
                    <label className="text-xs">{tr("Rang", "Rank")}
                      <select value={o.rank ?? ""} onChange={(e) => update(o.slug, { rank: e.target.value || undefined })} className={`${inputCls} ml-1 w-16 px-1`}>
                        <option value="">–</option>{RANK_ORDER.map((r) => <option key={r}>{r}</option>)}
                      </select>
                    </label>
                    <button type="button" onClick={() => setOwned(profile.owned.filter((x) => x.slug !== o.slug))} aria-label={`${tr("Retirer", "Remove")} ${p.name}`} className="h-8 w-8 rounded-lg border border-border text-sm hover:bg-surface-2">×</button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={exportJson} className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-2">{tr("Exporter (JSON)", "Export (JSON)")}</button>
            <button type="button" onClick={() => { if (confirm(tr("Effacer toutes mes données locales ?", "Erase all my local data?"))) setProfile(EMPTY); }} className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-2">{tr("Tout effacer", "Erase all")}</button>
          </div>
        </Card>
      </div>
    </>
  );
}
