export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://knbsr-fr.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "Kuroko's Global Guide";
export const GAME_VERSION = "101.109.21";
/** Moyen de contact pour signaler un défaut d'accessibilité (adresse ou lien). Vide tant que l'éditeur n'en a pas publié : la page Accessibilité l'indique alors honnêtement. */
export const A11Y_CONTACT: string = "thomas.lekieffredev@gmail.com";
/** Nom affiché dans « Fait avec ♥ par … » (pied de page). */
export const MADE_BY = "LTECH Development";
/** Date de l'audit interne cité par la page Accessibilité. */
export const A11Y_AUDIT_DATE = "2026-11-27";
/**
 * Mentions légales : identité de l'éditeur. VIDE tant que l'éditeur ne l'a pas renseignée : la page l'indique alors
 * honnêtement (« à renseigner »). Ne jamais inventer d'identité, d'adresse ou de contact.
 * Une personne qui édite à titre non professionnel peut rester anonyme si elle communique l'identité de l'hébergeur ;
 * dans ce cas, renseigner seulement LEGAL_CONTACT (adresse ou lien de contact) et laisser LEGAL_PUBLISHER vide.
 */
export const LEGAL_PUBLISHER: string = "LTECH Development";
export const LEGAL_CONTACT: string = "thomas.lekieffredev@gmail.com";
/** Hébergeur annoncé (déploiement prévu sur Vercel). À confirmer au déploiement. */
export const LEGAL_HOST = "Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, États-Unis (vercel.com)";

/** Gacha de vœu (joueur) : 10 tirages = 600 gemmes, soit 60 gemmes par tirage (relevé en jeu). Les autres bannières utilisent des tickets. */
export const PULL_COST_GEMS = 60;
/** Gemmes gratuites minimum par semaine avec toutes les tâches (voir le guide « Gemmes gratuites »). */
export const WEEKLY_FREE_GEMS = 470;
