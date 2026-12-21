import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import { PageHeader, RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  BOOKING_STATUSES,
  formatRupiah,
  formatTime,
  isBookingStatus,
  STATUS_LABEL,
  type BookingStatus,
} from "@/lib/booking";
import { adminBookingsQuery, PAGE_SIZE } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/booking")({
  validateSearch: (search: Record<string, unknown>): { status?: BookingStatus; page?: number } => {
    const status = search["status"];
    const page = Number(search["page"]);
    return {
      ...(isBookingStatus(status) ? { status } : {}),
      ...(Number.isInteger(page) && page > 1 ? { page } : {}),
    };
  },
  loaderDeps: ({ search }): { status: BookingStatus | "semua"; page: number } => ({
    status: search.status ?? "semua",
    page: search.page ?? 1,
  }),
  head: () => ({
    meta: pageMeta("Kelola Booking", "Lihat semua booking dan ubah status pengerjaannya.", {
      noindex: true,
    }),
  }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(adminBookingsQuery(deps.status, deps.page)),
  component: KelolaBookingPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  pendingComponent: RoutePending,
});

const FILTERS: { value: BookingStatus | "semua"; label: string }[] = [
  { value: "semua", label: "Semua" },
  ...BOOKING_STATUSES.map((status) => ({ value: status, label: STATUS_LABEL[status] })),
];

function KelolaBookingPage() {
  const search = Route.useSearch();
  const status = search.status ?? "semua";
  const page = search.page ?? 1;
  const { data } = useSuspenseQuery(adminBookingsQuery(status, page));
  const queryClient = useQueryClient();
  const totalPages = Math.max(1, Math.ceil(data.count / PAGE_SIZE));

  const updateStatus = useMutation({
    mutationFn: async (input: { id: string; status: BookingStatus }) => {
      const { error } = await supabase
        .from("bookings")
        .update({ status: input.status })
        .eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: (_data, input) => {
      toast.success(`Status diubah menjadi ${STATUS_LABEL[input.status]}.`);
    },
    onError: () => {
      toast.error("Status gagal diubah. Coba lagi.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["bookings"] }),
  });

  return (
    <>
      <PageHeader
        title="Kelola Booking"
        description="Pantau semua booking dan perbarui status pengerjaannya."
      />

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter status">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            to="/admin/booking"
            search={filter.value === "semua" ? {} : { status: filter.value }}
            role="tab"
            aria-selected={status === filter.value}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors",
              status === filter.value
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:border-primary hover:text-foreground",
            )}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {data.rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
          <p className="font-semibold">Tidak ada booking pada filter ini.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {data.rows.map((booking) => (
            <li
              key={booking.id}
              className="grid gap-4 rounded-2xl border bg-card p-5 shadow-soft md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center"
              data-testid="admin-booking-item"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-bold">{booking.service_name}</h2>
                  <StatusBadge status={booking.status} />
                </div>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {booking.profiles?.full_name ?? "Pelanggan"}
                  {booking.profiles?.username ? ` (@${booking.profiles.username})` : ""}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {booking.motorcycle} · <span className="font-semibold">{booking.plate}</span>
                </p>
              </div>
              <div className="text-sm">
                <p className="font-semibold">
                  {format(parseISO(booking.booking_date), "EEE, d MMM yyyy", { locale: localeId })}
                  {" · "}
                  {formatTime(booking.booking_time)}
                </p>
                <p className="font-display text-base font-bold text-primary">
                  {formatRupiah(booking.price)}
                </p>
              </div>
              <div className="md:w-44">
                <Select
                  value={booking.status}
                  disabled={updateStatus.isPending}
                  onValueChange={(value) => {
                    if (isBookingStatus(value) && value !== booking.status) {
                      updateStatus.mutate({ id: booking.id, status: value });
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label={`Ubah status booking ${booking.service_name} ${booking.plate}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BOOKING_STATUSES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {STATUS_LABEL[option]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Halaman {page} dari {totalPages} · {data.count} booking
          </p>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm" disabled={page <= 1}>
              <Link
                to="/admin/booking"
                search={(prev) => ({ ...prev, page: Math.max(1, page - 1) })}
                disabled={page <= 1}
              >
                <ChevronLeft aria-hidden="true" />
                Sebelumnya
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" disabled={page >= totalPages}>
              <Link
                to="/admin/booking"
                search={(prev) => ({ ...prev, page: page + 1 })}
                disabled={page >= totalPages}
              >
                Berikutnya
                <ChevronRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
