import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import CodesAdmin from "@/components/admin/CodesAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export const metadata: Metadata = { title: "Admin local", robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <AdminShell>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Codes cadeau", "Codes cadeau"]} backHref="/admin" />
      <CodesAdmin />
    </AdminShell>
  );
}
