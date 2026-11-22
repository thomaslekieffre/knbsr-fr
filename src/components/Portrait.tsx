/* eslint-disable @next/next/no-img-element */
import { hueOf, initials } from "@/lib/data";
import type { Player } from "@/lib/types";

/** Portrait générique : initiales + couleur d'école. Si `image` est renseigné, il est affiché à la place. */
export default function Portrait({ player, size = 56 }: { player: Pick<Player, "name" | "school" | "image">; size?: number }) {
  const hue = hueOf(player);
  if (player.image) {
    return <img src={player.image} alt="" width={size} height={size} className="shrink-0 rounded-xl object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-xl font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36, background: `hsl(${hue} 45% 38%)` }}
    >
      {initials(player.name)}
    </span>
  );
}
