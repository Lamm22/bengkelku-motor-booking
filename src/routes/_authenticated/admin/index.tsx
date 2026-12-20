import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { ClipboardList, Hourglass, Wallet, Wrench, type LucideIcon } from "lucide-react";

import { PageHeader, RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { BOOKING_STATUSES, formatRupiah, formatTime, STATUS_LABEL } from "@/lib/booking";
import { recentBookingsQuery, statsQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: pageMeta(
      "Dashboard Admin",
      "Ringkasan booking, antrean pengerjaan, dan pendapatan BengkelKu.",
      { noindex: true },
    ),
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(statsQuery),
      context.queryClient.ensureQueryData(recentBookingsQuery),
    ]),
  component: DashboardPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  pendingComponent: RoutePending,
});

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-5 shadow-soft",
        highlight ? "border-transparent bg-ink text-ink-foreground" : "bg-card",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p
          className={cn(
            "text-sm font-semibold",
            highlight ? "text-ink-foreground/70" : "text-muted-foreground",
          )}
        >
          {label}
        </p>
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg",
            highlight ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p
        className={cn(
          "mt-3 font-display text-3xl font-extrabold",
          highlight && "text-primary-glow",
        )}
      >
        {value}
      </p>
      <p className={cn("mt-1 text-xs", highlight ? "text-ink-foreground/55" : "text-muted-foreground")}>
        {hint}
      </p>
    </div>
  );
}

const BAR_COLOR = {
  menunggu: "bg-waiting",
  dikerjakan: "bg-progress",
  selesai: "bg-done",
  dibatalkan: "bg-cancelled",
} as const;

function DashboardPage() {
  const { data: stats } = useSuspenseQuery(statsQuery);
  const { data: recent } = useSuspenseQuery(recentBookingsQuery);

  return (
    <>
      <PageHeader title="Dashboard" description="Ringkasan aktivitas bengkel saat ini." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Booking"
          value={String(stats.total)}
          hint="Semua booking yang masuk"
          icon={ClipboardList}
        />
        <StatCard
          label="Menunggu"
          value={String(stats.menunggu)}
          hint="Belum mulai dikerjakan"
          icon={Hourglass}
        />
        <StatCard
          label="Dikerjakan"
          value={String(stats.dikerjakan)}
          hint="Sedang ditangani mekanik"
          icon={Wrench}
        />
        <StatCard
          label="Pendapatan"
          value={formatRupiah(stats.pendapatan)}
          hint="Dari booking berstatus Selesai"
          icon={Wallet}
          highlight
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-labelledby="terbaru">
          <div className="flex items-center justify-between gap-3">
            <h2 id="terbaru" className="text-lg font-bold">
              Booking Terbaru
            </h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/booking">Lihat semua</Link>
            </Button>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Belum ada booking.</p>
          ) : (
            <ul className="mt-3 divide-y">
              {recent.map((booking) => (
                <li
                  key={booking.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {booking.service_name}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {booking.profiles?.full_name ?? "Pelanggan"}
                      </span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {booking.motorcycle} ({booking.plate}) ·{" "}
                      {format(parseISO(booking.booking_date), "d MMM yyyy", { locale: localeId })},{" "}
                      {formatTime(booking.booking_time)}
                    </p>
                  </div>
                  <StatusBadge status={booking.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-labelledby="status">
          <h2 id="status" className="text-lg font-bold">
            Sebaran Status
          </h2>
          <ul className="mt-4 space-y-4">
            {BOOKING_STATUSES.map((status) => {
              const count = stats[status];
              const percent = stats.total === 0 ? 0 : Math.round((count / stats.total) * 100);
              return (
                <li key={status}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{STATUS_LABEL[status]}</span>
                    <span className="text-muted-foreground">
                      {count} · {percent}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", BAR_COLOR[status])}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
