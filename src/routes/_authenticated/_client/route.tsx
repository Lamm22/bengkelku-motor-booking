import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { CalendarPlus, History, Wrench } from "lucide-react";

import { AppShell, type NavItem } from "@/components/app-shell";

const NAV: NavItem[] = [
  { to: "/layanan", label: "Layanan", icon: Wrench },
  { to: "/booking", label: "Booking", icon: CalendarPlus },
  { to: "/riwayat", label: "Riwayat", icon: History },
];

export const Route = createFileRoute("/_authenticated/_client")({
  beforeLoad: ({ context }) => {
    if (context.session.role === "admin") {
      throw redirect({ to: "/admin" });
    }
  },
  component: ClientLayout,
});

function ClientLayout() {
  const { session } = Route.useRouteContext();
  return (
    <AppShell session={session} nav={NAV}>
      <Outlet />
    </AppShell>
  );
}
