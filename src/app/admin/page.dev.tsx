import Dashboard from "@/components/admin/Dashboard";
import { TrTitleBar } from "@/components/TitleBar";

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["Admin local", "Local admin"]} title={["Tableau de bord", "Dashboard"]} />
      <Dashboard />
    </>
  );
}
