import FilesAdmin from "@/components/admin/FilesAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Fichiers JSON", "Fichiers JSON"]} backHref="/admin" />
      <FilesAdmin />
    </>
  );
}
