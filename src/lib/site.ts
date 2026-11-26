export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "Kuroko's Global Guide";
export const GAME_VERSION = "101.109.21";
/** Moyen de contact pour signaler un défaut d'accessibilité (adresse ou lien). Vide tant que l'éditeur n'en a pas publié : la page Accessibilité l'indique alors honnêtement. */
export const A11Y_CONTACT: string = "";
/** Date de l'audit interne cité par la page Accessibilité. */
export const A11Y_AUDIT_DATE = "2026-11-27";
