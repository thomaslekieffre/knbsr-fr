import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import EventsAdmin from "@/components/admin/EventsAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export const metadata: Metadata = { title: "Admin local", robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <AdminShell>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Événements", "Événements"]} backHref="/admin" />
      <EventsAdmin />
    </AdminShell>
  );
}
