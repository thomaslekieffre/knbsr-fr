/**
 * API de l'admin local. Fichier `.dev.ts` : n'est une route QUE si next.config.ts l'active (serveur de développement) ;
 * dans `next build` il est ignoré (aucune route /api/admin n'existe en production). Le contrôle ci-dessous est
 * une seconde barrière (défense en profondeur).
 */
import { NextResponse } from "next/server";
import { checkAdminRequest } from "@/lib/admin/guard";
import * as admin from "@/lib/admin/server";

export const dynamic = "force-dynamic";

const deny = (status: number, reason: string) =>
  status === 404 ? new NextResponse("Not Found", { status: 404 }) : NextResponse.json({ ok: false, error: reason }, { status });

async function handle(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const g = checkAdminRequest({
    nodeEnv: process.env.NODE_ENV,
    method: req.method,
    host: req.headers.get("host"),
    origin: req.headers.get("origin"),
    referer: req.headers.get("referer"),
    contentType: req.headers.get("content-type"),
  });
  if (!g.ok) return deny(g.status, g.reason);
  const { action } = await ctx.params;
  const url = new URL(req.url);
  const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
  try {
    if (req.method === "GET") {
      switch (action) {
        case "state": return json(await admin.state());
        case "bundle": return json(admin.bundle());
        case "read": { const r = admin.readFileInfo(url.searchParams.get("path")); return json(r, r.ok ? 200 : 400); }
        case "list": { const r = admin.listDir(url.searchParams.get("dir")); return json(r, r.ok ? 200 : 400); }
        default: return deny(404, "");
      }
    }
    if (req.method === "POST") {
      const text = await req.text();
      if (text.length > 3_000_000) return json({ ok: false, error: "Requête trop volumineuse." }, 413);
      let body: unknown;
      try { body = JSON.parse(text); } catch { return json({ ok: false, error: "Corps JSON illisible." }, 400); }
      switch (action) {
        case "apply": { const r = await admin.applyOps(body); return json(r, r.ok ? 200 : r.stage === "build" ? 500 : 422); }
        case "undo": { const r = await admin.undoFile((body as { path?: unknown })?.path); return json(r, r.ok ? 200 : 400); }
        case "publish": { const r = await admin.publishChanges((body as { message?: unknown })?.message); return json(r, r.ok ? 200 : 400); }
        default: return deny(404, "");
      }
    }
    return deny(405, "Méthode non autorisée.");
  } catch (e) {
    return json({ ok: false, error: `Erreur interne : ${(e as Error).message}` }, 500);
  }
}

export { handle as GET, handle as POST };
