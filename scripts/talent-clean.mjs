// Nettoyage des fautes de lecture (OCR) les plus régulières dans les textes de talent : le crochet fermant « ] » lu comme
// l / j / i / ı / J collé au dernier mot du titre, et le crochet ouvrant « [ » lu comme T / I / ! / r / † / • / ' / ".
// Appliqué à la génération des données (build-data) : les fichiers sources ne sont jamais modifiés.
const NOT_GLITCH = new Set(["formel", "exceptionnel", "visuel", "latéral", "bestial", "impérial", "maximal", "streetball", "envol", "repli", "cramoisi", "initial", "final", "total", "normal", "spécial", "vital"]);
const NAMES = /^(Atsushi|Daiki|Junpei|Kazunari|Satoshi|Shinji|Shôichi|Shun|Koji|Kôki|Kôsuke|Taiga|Tetsuya|Yukio|Seijûrô|Shintarô|Mitsuhiro|Ryôta|Ryô|Tatsuya|Taisuke|Rinnosuke|Yoshitaka|Liu|Mitobe|Hyûga|Takao|Kise|Kagami|Aomine|d'Atsushi)$/;
const GLITCH = /([A-Za-zÀ-ÿ'’-]{4,}?)([lLjJıi])(?=\s+[A-ZÀ-Ý])/g;

export function cleanTalentText(text) {
  if (typeof text !== "string" || !text) return text;
  let t = text;
  // 1) crochet fermant manquant : mot + glitch + espace + majuscule, dans les 70 premiers caractères d'un segment
  t = t.replace(GLITCH, (m, stem, g, off) => {
    const word = stem + g;
    if (NOT_GLITCH.has(word.toLowerCase()) || NAMES.test(word)) return m;
    if (off > 90 && !/[\[\]]/.test(t.slice(Math.max(0, off - 90), off))) return m;
    if (/[jJıı]/.test(g)) return `${stem}]`;
    // l / i : glitch seulement si le radical se termine par une voyelle muette ou une lettre de fin de titre usuelle
    if (/[eéèaâîuû]$/.test(stem) || (g === "i" && /[nts]$/.test(stem))) return `${stem}]`;
    return m;
  });
  // 2) crochet ouvrant lu comme une autre lettre/symbole, juste avant une majuscule (début de texte)
  t = t.replace(/^[TIr†•'"!1\s]{1,2}(?=[A-ZÀ-Ý][a-zà-ÿ])/, "[");
  t = t.replace(/^F(?=i?nstinct|inébranlable)/, "[I");
  t = t.replace(/^T(?=interception)/, "[I");
  t = t.replace(/^(Coupe éclair)i(?=\s)/, "$1]");
  // « ] » lu comme « 1 » juste avant la phrase, dans le titre du début
  t = t.replace(/^([^\]\[]{3,50}?) 1 (?=[A-ZÀ-Ý])/, "$1] ");
  // 3) crochet ouvrant absent alors que la fermeture est présente dans les 60 premiers caractères
  if (!t.startsWith("[")) {
    const close = t.indexOf("]");
    if (close > 0 && close < 60 && !t.slice(0, close).includes("[")) t = "[" + t;
  }
  return t;
}
