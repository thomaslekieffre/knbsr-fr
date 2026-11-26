import Image from "next/image";
import { hueOf, initials } from "@/lib/data";
import type { Player } from "@/lib/types";

type P = Pick<Player, "slug" | "name" | "school" | "hasPortrait">;

/** Portrait du jeu (next/image) ; sans fichier : initiales sur fond de couleur d'école. */
export default function Portrait({ player, sizes, priority, decorative }: { player: P; sizes: string; priority?: boolean; decorative?: boolean }) {
  if (player.hasPortrait) {
    return (
      <Image src={`/portraits/${player.slug}.png`} alt={decorative ? "" : player.name} width={288} height={370} sizes={sizes} priority={priority} className="block h-full w-full bg-gradient-to-b from-[#d6e6fb] to-[#9fc2ee] object-contain object-bottom" />
    );
  }
  return (
    <span {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": player.name })} className="flex h-full w-full items-center justify-center text-3xl font-black text-white" style={{ background: `hsl(${hueOf(player)} 45% 38%)` }}>
      {initials(player.name)}
    </span>
  );
}
