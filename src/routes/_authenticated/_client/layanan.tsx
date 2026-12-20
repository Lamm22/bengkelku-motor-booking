import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CircleDot,
  Clock,
  Cog,
  Disc3,
  Droplets,
  Gauge,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { PageHeader, RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { formatDuration, formatRupiah } from "@/lib/booking";
import { servicesQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_client/layanan")({
  head: () => ({
    meta: pageMeta(
      "Layanan",
      "Daftar layanan servis motor BengkelKu lengkap dengan harga dan durasi pengerjaan.",
      { noindex: true },
    ),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  component: LayananPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  pendingComponent: RoutePending,
});

function iconFor(name: string): LucideIcon {
  const n = name.toLowerCase();
  if (n.includes("oli")) return Droplets;
  if (n.includes("rem")) return Disc3;
  if (n.includes("ban")) return CircleDot;
  if (n.includes("tune")) return Gauge;
  if (n.includes("besar")) return Cog;
  return Wrench;
}

function LayananPage() {
  const { data: services } = useSuspenseQuery(servicesQuery);

  return (
    <>
      <PageHeader
        title="Layanan Servis"
        description="Pilih servis yang dibutuhkan motor Anda, lalu booking jadwalnya."
      />
      {services.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
          <p className="font-semibold">Belum ada layanan tersedia.</p>
          <p className="mt-1 text-sm text-muted-foreground">Silakan cek kembali nanti.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => {
            const Icon = iconFor(service.name);
            return (
              <li
                key={service.id}
                className="flex flex-col rounded-2xl border bg-card p-5 shadow-soft transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
                    <Clock className="size-3" aria-hidden="true" />
                    {formatDuration(service.duration_minutes)}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold">{service.name}</h2>
                <p className="mt-1 flex-1 text-sm text-muted-foreground">{service.description}</p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4">
                  <p className="font-display text-xl font-extrabold text-primary">
                    {formatRupiah(service.price)}
                  </p>
                  <Button asChild size="sm">
                    <Link to="/booking" search={{ layanan: service.id }}>
                      Booking
                    </Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
