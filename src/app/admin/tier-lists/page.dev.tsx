import TierAdmin from "@/components/admin/TierAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Tier lists", "Tier lists"]} backHref="/admin" />
      <TierAdmin />
    </>
  );
}
