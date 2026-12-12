import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/portal/PageHeader";

export const Route = createFileRoute("/_authenticated/")({
  component: Dashboard,
});

// Placeholder: o dashboard de verdade entra na Task 2.
function Dashboard() {
  return <PageHeader titulo="Dashboard" subtitulo="Visão geral do escritório" />;
}
