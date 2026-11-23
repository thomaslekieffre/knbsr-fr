import HomeContent, { type HomeData } from "@/components/HomeContent";
import { events, getPlayer, guides, players } from "@/lib/data";
import { defaultHero, heroPool, homeStats, playerStrip, recentEvents, recentGuides, shortName, tierPicks } from "@/lib/home";
import { latestPatch } from "@/lib/tierlists";

const portrait = (p: { slug: string; name: string; school?: string; hasPortrait?: boolean }) => ({ slug: p.slug, name: p.name, school: p.school, hasPortrait: p.hasPortrait });

const HERO_SLUG = "taiga-kagami";

export default function Home() {
  const patch = latestPatch();
  const picks = tierPicks(patch);
  // Page statique : le serveur rend le joueur par défaut (Kagami, choix éditorial, sinon le premier avec grand visuel) ;
  // le client tire ensuite au hasard parmi tous les joueurs ayant un grand visuel.
  const pool = heroPool(players);
  const hero = defaultHero(pool, HERO_SLUG);
  const data: HomeData = {
    hero: hero ?? null,
    heroPool: pool,
    stats: homeStats(players, events.filter((e) => !e.indicative)),
    events: recentEvents(events).map(({ id, name, start, status }) => ({ id, name, start, status })),
    tier: patch
      ? {
          patchName: patch.patch.name,
          draft: !!patch.draft,
          ranked: picks.ranked,
          players: picks.slugs.flatMap((s) => { const p = getPlayer(s); return p ? [portrait(p)] : []; }),
        }
      : null,
    strip: playerStrip(players).map((p) => ({ ...portrait(p), short: shortName(p.name) })),
    playerTotal: players.length,
    guides: recentGuides(guides).map(({ slug, category, status, fr, en }) => ({
      slug, category, status, fr: { title: fr.title, summary: fr.summary }, en: { title: en.title, summary: en.summary },
    })),
  };
  return <HomeContent data={data} />;
}
