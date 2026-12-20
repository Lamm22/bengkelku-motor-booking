import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { SessionInfo } from "@/lib/queries";

export interface NavItem {
  to: "/layanan" | "/booking" | "/riwayat" | "/admin" | "/admin/booking" | "/admin/layanan";
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const linkBase =
  "inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground whitespace-nowrap";
const linkActive = "bg-ink text-ink-foreground hover:bg-ink hover:text-ink-foreground";

export function AppShell({
  session,
  nav,
  children,
}: {
  session: SessionInfo;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  const links = nav.map((item) => (
    <Link
      key={item.to}
      to={item.to}
      className={linkBase}
      activeProps={{ className: linkActive }}
      activeOptions={{ exact: item.exact ?? false, includeSearch: false }}
    >
      <item.icon className="size-4 shrink-0" aria-hidden="true" />
      {item.label}
    </Link>
  ));

  return (
    <div className="min-h-screen bg-background">
      <div className="hazard-stripes h-1.5" aria-hidden="true" />
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to={session.role === "admin" ? "/admin" : "/layanan"} aria-label="BengkelKu">
            <Logo />
          </Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Menu utama">
            {links}
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <div className="min-w-0 text-right leading-tight">
              <p className="truncate text-sm font-semibold">{session.fullName}</p>
              <p className="text-xs text-muted-foreground">
                {session.role === "admin" ? "Admin" : "Client"}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              className="shrink-0"
            >
              <LogOut aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
              <span className="sr-only sm:hidden">Keluar</span>
            </Button>
          </div>
        </div>
        <nav
          className="flex items-center gap-1 overflow-x-auto border-t px-4 py-2 md:hidden"
          aria-label="Menu utama"
        >
          {links}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
