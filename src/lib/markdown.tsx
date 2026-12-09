import type { ReactNode } from "react";

export type Block =
  | { type: "h2" | "h3"; text: string; id: string }
  | { type: "p" | "quote"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "img"; alt: string; src: string };

const isRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isSep = (l: string) => /^\s*\|?(\s*:?-{2,}:?\s*\|)+\s*:?-*:?\s*\|?\s*$/.test(l);
const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

const slugify = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Markdown minimal : ##, ###, paragraphes, listes - / 1., citations >, tableaux | a | b |, images ![alt](/chemin). */
export function parseBlocks(md: string): Block[] {
  const out: Block[] = [];
  const lines = md.split(/\r?\n/);
  let para: string[] = [];
  const flush = () => { if (para.length) out.push({ type: "p", text: para.join(" ") }); para = []; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let m: RegExpExecArray | null;
    if (!l.trim()) { flush(); continue; }
    if ((m = /^(#{2,3})\s+(.*)$/.exec(l))) { flush(); out.push({ type: m[1].length === 2 ? "h2" : "h3", text: m[2], id: slugify(m[2]) }); continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      flush();
      const ordered = /^\s*\d+\./.test(l);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ""));
      i--;
      out.push({ type: ordered ? "ol" : "ul", items });
      continue;
    }
    if (isRow(l) && i + 1 < lines.length && isSep(lines[i + 1])) {
      flush();
      const head = cells(l);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && isRow(lines[i])) rows.push(cells(lines[i++]));
      i--;
      out.push({ type: "table", head, rows });
      continue;
    }
    if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(l))) { flush(); out.push({ type: "img", alt: m[1], src: m[2] }); continue; }
    if (/^>\s?/.test(l)) { flush(); out.push({ type: "quote", text: l.replace(/^>\s?/, "") }); continue; }
    para.push(l.trim());
  }
  flush();
  return out;
}

export const wordCount = (md: string) => md.split(/\s+/).filter(Boolean).length;
/** Temps de lecture en minutes (≈ 200 mots/min), minimum 1. */
export const readingMinutes = (md: string) => Math.max(1, Math.round(wordCount(md) / 200));

/** Gras, italique, code, liens [texte](url). */
export function inline(text: string): ReactNode[] {
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  return text.split(re).map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i} className="rounded bg-soft px-1">{part.slice(1, -1)}</code>;
    if (part.startsWith("[")) {
      const m = /\[([^\]]+)\]\(([^)]+)\)/.exec(part)!;
      return <a key={i} href={m[2]} {...(/^https?:/.test(m[2]) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{m[1]}</a>;
    }
    if (part.startsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function Markdown({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose-game text-[17px]">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2": return <h2 key={i} id={b.id}>{b.text}</h2>;
          case "h3": return <h3 key={i} id={b.id}>{b.text}</h3>;
          case "ul": return <ul key={i}>{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ul>;
          case "ol": return <ol key={i} className="mb-4 ml-5 list-decimal leading-[1.7]">{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ol>;
          case "table": return (
            <div key={i} className="my-5 overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-left text-[15px] leading-snug">
                <thead className="bg-soft"><tr>{b.head.map((h, j) => <th key={j} className="px-3 py-2 font-black">{inline(h)}</th>)}</tr></thead>
                <tbody>{b.rows.map((r, j) => <tr key={j} className="border-t border-line align-top">{b.head.map((_, k) => <td key={k} className={`px-3 py-2 ${k === 0 ? "font-bold" : ""}`}>{inline(r[k] ?? "")}</td>)}</tr>)}</tbody>
              </table>
            </div>
          );
          case "img": return (
            <figure key={i} className="my-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.src} alt={b.alt} loading="lazy" className="w-full rounded-xl border border-line" />
              {b.alt && <figcaption className="mt-1 text-center text-[13px] opacity-70">{b.alt}</figcaption>}
            </figure>
          );
          case "quote": return <blockquote key={i} className="my-4 border-l-4 border-blue pl-4 italic">{inline(b.text)}</blockquote>;
          default: return <p key={i}>{inline(b.text)}</p>;
        }
      })}
    </div>
  );
}
