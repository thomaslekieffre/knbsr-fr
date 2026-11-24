import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminNav from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui";

export const metadata: Metadata = { title: "Admin local", robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Seconde barrière : ce fichier n'est de toute façon une route que pour `next dev` (voir next.config.ts).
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
