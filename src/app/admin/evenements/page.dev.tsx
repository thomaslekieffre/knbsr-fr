import EventsAdmin from "@/components/admin/EventsAdmin";
import { TrTitleBar } from "@/components/TitleBar";

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Événements", "Événements"]} backHref="/admin" />
      <EventsAdmin />
    </>
  );
}
