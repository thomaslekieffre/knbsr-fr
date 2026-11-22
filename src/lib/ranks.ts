export const RANK_ORDER = ["SS", "S", "A", "B", "C", "D"];
export const rankIdx = (r?: string) => (r ? (RANK_ORDER.indexOf(r) === -1 ? 99 : RANK_ORDER.indexOf(r)) : 100);
