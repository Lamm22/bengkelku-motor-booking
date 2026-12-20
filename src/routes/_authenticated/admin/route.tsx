import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { ClipboardList, LayoutDashboard, Wrench } from "lucide-react";

import { AppShell, type NavItem } from "@/components/app-shell";

const NAV: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/booking", label: "Kelola Booking", icon: ClipboardList },
  { to: "/admin/layanan", label: "Kelola Layanan", icon: Wrench },
];

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: ({ context }) => {
    if (context.session.role !== "admin") {
      throw redirect({ to: "/layanan" });
    }
  },
  component: AdminLayout,
});

function AdminLayout() {
  const { session } = Route.useRouteContext();
  return (
    <AppShell session={session} nav={NAV}>
      <Outlet />
    </AppShell>
  );
}
