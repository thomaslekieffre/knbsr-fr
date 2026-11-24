import { notFound } from "next/navigation";
import AdminNav from "./AdminNav";
import { Notice } from "@/components/ui";

/** Cadre commun des pages /admin (pas de layout.dev.tsx : le générateur de types de Next ne le gère pas avec pageExtensions). */
export default function AdminShell({ children }: { children: React.ReactNode }) {
  // Seconde barrière : les pages `.dev.tsx` ne sont de toute façon des routes que pour `next dev` (voir next.config.ts).
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <div className="flex flex-col gap-5">
      <Notice tone="info" title="Admin local (développement uniquement)">
        <p className="m-0">Les modifications sont écrites dans les fichiers du projet. Rien n&apos;est envoyé en ligne : « Publier » crée seulement un commit local, tu fais ensuite le <code>git push</code> toi-même.</p>
      </Notice>
      <AdminNav />
      {children}
    </div>
  );
}
