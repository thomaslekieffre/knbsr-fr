import type { ComponentType, SVGProps } from "react";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

/** Base commune : trait arrondi 2 px, currentColor, décoratif (aria-hidden). */
function Icon({ size = 22, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {children}
    </svg>
  );
}

export type NavIconName = "home" | "players" | "tier" | "events" | "guides" | "codes" | "sources" | "tools" | "search";

/** Accueil : maison. */
export const HomeIcon = (p: IconProps) => <Icon {...p}><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5v-5.5h4v5.5" /></Icon>;
/** Joueurs : silhouette (tête + épaules). */
export const PlayersIcon = (p: IconProps) => <Icon {...p}><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20c.6-4 3.5-6.2 7.5-6.2s6.9 2.2 7.5 6.2" /></Icon>;
/** Tier list : trois barres de classement (podium). */
export const TierIcon = (p: IconProps) => <Icon {...p}><path d="M9 20V6h6v14" /><path d="M3.5 20v-8H9" /><path d="M15 20v-5h5.5v5" /><path d="M2.5 20h19" /></Icon>;
/** Événements : calendrier. */
export const EventsIcon = (p: IconProps) => <Icon {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></Icon>;
/** Guides : livre ouvert. */
export const GuidesIcon = (p: IconProps) => <Icon {...p}><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5Z" /><path d="M12 6.5v13" /></Icon>;
/** Codes : cadeau (boîte + ruban). */
export const CodesIcon = (p: IconProps) => <Icon {...p}><rect x="3.5" y="9" width="17" height="11" rx="2" /><path d="M2.5 9h19v-2.5h-19zM12 6.5V20" /><path d="M12 6.5C10 6.5 8 5.8 8 4.4 8 3 10.5 3.2 12 6.5Zm0 0C14 6.5 16 5.8 16 4.4 16 3 13.5 3.2 12 6.5Z" /></Icon>;
/** Sources : lien (deux maillons). */
export const SourcesIcon = (p: IconProps) => <Icon {...p}><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></Icon>;
/** Outils : clé à molette stylisée (curseurs). */
export const ToolsIcon = (p: IconProps) => <Icon {...p}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2.2" /><circle cx="8" cy="17" r="2.2" /></Icon>;
/** Recherche : loupe. */
export const SearchIcon = (p: IconProps) => <Icon {...p}><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></Icon>;

export const NAV_ICONS: Record<NavIconName, ComponentType<IconProps>> = {
  home: HomeIcon, players: PlayersIcon, tier: TierIcon, events: EventsIcon, guides: GuidesIcon, codes: CodesIcon, sources: SourcesIcon, tools: ToolsIcon, search: SearchIcon,
};
