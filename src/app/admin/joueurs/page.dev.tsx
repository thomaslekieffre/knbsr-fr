import PlayersAdmin from "@/components/admin/PlayersAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Joueurs", "Joueurs"]} backHref="/admin" />
      <PlayersAdmin />
    </>
  );
}
