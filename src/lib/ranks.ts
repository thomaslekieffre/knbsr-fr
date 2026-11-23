export const RANK_ORDER = ["SS", "S", "A", "B", "C", "D"];
export const rankIdx = (r?: string) => (r ? (RANK_ORDER.indexOf(r) === -1 ? 99 : RANK_ORDER.indexOf(r)) : 100);
/** Couleurs de rang (jetons CSS) ; texte blanc gras ≥ 18 px (contraste ≥ 3:1). */
export const RANK_VAR: Record<string, string> = {
  SS: "var(--rank-ss)", S: "var(--rank-s)", A: "var(--rank-a)", B: "var(--rank-b)", C: "var(--rank-c)", D: "var(--rank-d)",
};
export const rankColor = (r?: string) => (r && RANK_VAR[r]) || "var(--slate)";
