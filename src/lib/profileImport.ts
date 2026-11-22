/**
 * STUB — extraction de profil par IA (non branchée).
 *
 * Contrat prévu : on reçoit les captures d'écran de l'utilisateur (File[]) et on renvoie la liste
 * des persos possédés avec leurs niveaux. Aujourd'hui cette fonction ne fait RIEN : elle n'appelle
 * aucune API externe, n'envoie aucune image et n'enregistre rien côté serveur.
 *
 * Pour la brancher plus tard :
 *  1. Créer une route (ex. src/app/api/profile-import/route.ts) ou une server action qui reçoit les
 *     images en multipart, appelle le service de vision choisi (la clé API doit rester dans une
 *     variable d'environnement serveur, JAMAIS dans le dépôt) et renvoie un `ImportedProfile`.
 *  2. Remplacer le corps de `extractProfileFromImages` par un fetch vers cette route.
 *  3. Garder la validation : ne retenir que les slugs existant dans le catalogue, et laisser
 *     l'utilisateur corriger le résultat avant de le sauvegarder (en localStorage uniquement).
 */
export type ImportedPlayer = { slug: string; level?: number; rank?: string; talentPct?: number };
export type ImportedProfile = { gameId?: string; players: ImportedPlayer[] };

export class NotImplementedError extends Error {
  constructor() {
    super("profile-import-not-implemented");
    this.name = "NotImplementedError";
  }
}

export async function extractProfileFromImages(images: File[]): Promise<ImportedProfile> {
  void images;
  throw new NotImplementedError();
}
