"use client";
import Link from "next/link";
import { useTr } from "@/i18n";
import { useUrlParams } from "@/components/events/calendarUi";

type P = { slug: string; name: string; position: string | null; school: string | null; title: string | null; bars: Record<string, number>; skills: string[]; bonds: string[]; skins: number; hasPortrait: boolean };
const BARS: [string, string, string][] = [["physical_ability", "Physique", "Physical"], ["special_ability", "Capacité spéciale", "Special ability"], ["spirit", "Mental", "Spirit"], ["stamina", "Endurance", "Stamina"], ["technique", "Technique", "Technique"]];

export default function Compare({ players }: { players: P[] }) {
  const tr = useTr();
  const [params, setParams] = useUrlParams();
  const a = players.find((p) => p.slug === params.get("a")) ?? null;
  const b = players.find((p) => p.slug === params.get("b")) ?? null;
  const sorted = [...players].sort((x, y) => x.name.localeCompare(y.name));
  const total = (p: P) => Object.values(p.bars).reduce((s, v) => s + v, 0);

  const picker = (key: "a" | "b", cur: P | null, label: string) => (
    <label className="field">{label}
      <select className="input" value={cur?.slug ?? ""} onChange={(e) => setParams({ [key]: e.target.value || null })}>
        <option value="">{tr("Choisir un joueur", "Choose a player")}</option>
        {sorted.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
      </select>
    </label>
  );

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={(e) => e.preventDefault()} className="panel grid gap-4 p-5 sm:grid-cols-2" aria-label={tr("Joueurs à comparer", "Players to compare")}>
        {picker("a", a, tr("Premier joueur", "First player"))}
        {picker("b", b, tr("Second joueur", "Second player"))}
      </form>

      {a && b ? (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <caption className="sr-only">{tr("Comparaison de", "Comparison of")} {a.name} {tr("et", "and")} {b.name}</caption>
            <thead>
              <tr className="bg-soft">
                <th scope="col" className="p-4 text-sm font-extrabold text-muted"><span className="sr-only">{tr("Critère", "Criterion")}</span></th>
                {[a, b].map((p) => (
                  <th key={p.slug} scope="col" className="p-4 align-top">
                    <Link href={`/players/${p.slug}`} className="flex items-center gap-3 text-lg font-black text-blue-deep underline">
                      {p.hasPortrait && <span aria-hidden="true" className="block h-14 w-14 shrink-0 rounded-full bg-panel bg-cover bg-top" style={{ backgroundImage: `url(/portraits/${p.slug}.png)` }} />}
                      {p.name}
                    </Link>
                    <div className="mt-1 text-sm font-bold text-muted">{[p.position, p.school].filter(Boolean).join(" · ")}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BARS.map(([k, fr, en]) => <Row key={k} label={tr(fr, en)} a={a.bars[k]} b={b.bars[k]} />)}
              <Row label={tr("Total des barres", "Bars total")} a={total(a)} b={total(b)} />
              <tr className="border-t-2 border-line"><th scope="row" className="p-4 text-sm font-extrabold text-muted">{tr("Compétences", "Skills")}</th>{[a, b].map((p) => <td key={p.slug} className="p-4 text-sm font-bold"><ol className="m-0 list-decimal pl-5">{p.skills.map((s, i) => <li key={i}>{s}</li>)}</ol></td>)}</tr>
              <tr className="border-t-2 border-line"><th scope="row" className="p-4 text-sm font-extrabold text-muted">{tr("Liens", "Bonds")}</th>{[a, b].map((p) => <td key={p.slug} className="p-4 text-sm font-bold">{p.bonds.length ? p.bonds.join(", ") : "–"}</td>)}</tr>
              <tr className="border-t-2 border-line"><th scope="row" className="p-4 text-sm font-extrabold text-muted">Skins</th>{[a, b].map((p) => <td key={p.slug} className="p-4 text-sm font-bold">{p.skins}</td>)}</tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className="m-0 rounded-2xl border-[3px] border-dashed border-[#b9cdf0] bg-panel/60 px-4 py-6 text-center font-bold text-muted">{tr("Choisis deux joueurs pour les comparer.", "Choose two players to compare them.")}</p>
      )}
    </div>
  );
}

function Row({ label, a, b }: { label: string; a?: number; b?: number }) {
  const win = (x?: number, y?: number) => x !== undefined && y !== undefined && x > y;
  const cell = (x?: number, y?: number) => <td className={`p-4 text-lg font-black ${win(x, y) ? "text-[#0b6b3a]" : ""}`}>{x ?? "–"}{win(x, y) && <span aria-hidden="true"> ▲</span>}</td>;
  return <tr className="border-t-2 border-line"><th scope="row" className="p-4 text-sm font-extrabold text-muted">{label}</th>{cell(a, b)}{cell(b, a)}</tr>;
}
