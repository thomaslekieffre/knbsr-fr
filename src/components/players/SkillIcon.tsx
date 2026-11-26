import Image from "next/image";

/** Icône de compétence du jeu, rognée en rond (le recadrage embarque un peu de décor aux coins). Décorative : le nom est toujours en texte à côté. */
export default function SkillIcon({ slug, slot, className = "h-16 w-16", ring }: { slug: string; slot: number; className?: string; ring?: string }) {
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden rounded-full ${className}`} style={ring ? { boxShadow: `0 0 0 3px ${ring}` } : undefined} aria-hidden="true">
      <Image src={`/skills/${slug}/${slot}.jpg`} alt="" width={156} height={156} sizes="96px" className="h-full w-full scale-[1.13] object-cover" />
    </span>
  );
}
