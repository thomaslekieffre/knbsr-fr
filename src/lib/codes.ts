export type GiftCode = { code: string; reward: string | null; region: string; expires: string | null; permanent?: boolean; verified: boolean; added: string; source: string };
export type CodeState = "expired" | "limited" | "permanent" | "open" | "unverified";
export type CodeStatus = { state: CodeState; /** jours restants (0 = dernier jour), seulement pour "limited" */ daysLeft?: number };

const DAY = 86_400_000;
const utc = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Statut d'un code à la date `today` (YYYY-MM-DD). Un code daté reste valable tout son dernier jour. */
export function codeStatus(c: Pick<GiftCode, "expires" | "verified" | "permanent">, today: string): CodeStatus {
  if (c.expires) {
    const left = Math.round((utc(c.expires) - utc(today)) / DAY);
    if (left < 0) return { state: "expired" };
    return { state: "limited", daysLeft: left };
  }
  if (c.permanent) return { state: "permanent" };
  return { state: c.verified ? "open" : "unverified" };
}

const RANK: Record<CodeState, number> = { limited: 0, permanent: 1, open: 1, unverified: 2, expired: 3 };
/** Ordre : à durée limitée (le plus proche d'abord), actifs, non vérifiés, périmés (le plus récent d'abord). */
export function sortCodes(list: GiftCode[], today: string): GiftCode[] {
  return [...list].sort((a, b) => {
    const sa = codeStatus(a, today), sb = codeStatus(b, today);
    if (sa.state !== sb.state) return RANK[sa.state] - RANK[sb.state];
    if (sa.state === "expired") return (b.expires ?? "").localeCompare(a.expires ?? "");
    return (a.expires ?? "9").localeCompare(b.expires ?? "9") || a.code.localeCompare(b.code);
  });
}
