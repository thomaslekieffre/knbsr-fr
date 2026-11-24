import GuidesAdmin from "@/components/admin/GuidesAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Guides", "Guides"]} backHref="/admin" />
      <GuidesAdmin />
    </>
  );
}
