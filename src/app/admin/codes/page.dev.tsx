import CodesAdmin from "@/components/admin/CodesAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Codes cadeau", "Codes cadeau"]} backHref="/admin" />
      <CodesAdmin />
    </>
  );
}
