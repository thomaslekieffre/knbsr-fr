import HomeContent from "@/components/HomeContent";
import { events, guides, players } from "@/lib/data";
import { latestPatch } from "@/lib/tierlists";

export default function Home() {
  const last = latestPatch();
  return <HomeContent counts={{ players: players.length, events: events.length, patch: last ? last.patch.id.toUpperCase() : "–", guides: guides.length }} />;
}
