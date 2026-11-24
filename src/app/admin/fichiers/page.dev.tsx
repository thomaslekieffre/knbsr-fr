import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import FilesAdmin from "@/components/admin/FilesAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export const metadata: Metadata = { title: "Admin local", robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <AdminShell>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Fichiers JSON", "Fichiers JSON"]} backHref="/admin" />
      <FilesAdmin />
    </AdminShell>
  );
}
