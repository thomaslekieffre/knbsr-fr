// Lien de partage de tier list : pur, utilisable côté client.
/** Extrait le paramètre `d` d'un lien `/tier-list/partage#d=…` (URL complète, chemin ou fragment seul). */
export function extractShareData(input: string): string {
  const s = input.trim();
  const hash = s.includes("#") ? s.slice(s.indexOf("#") + 1) : s.startsWith("d=") ? s : "";
  for (const part of hash.split("&")) if (part.startsWith("d=")) return part.slice(2);
  return "";
}
