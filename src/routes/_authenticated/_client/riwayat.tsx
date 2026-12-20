import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Bike, CalendarDays, CalendarPlus, Clock } from "lucide-react";
import { toast } from "sonner";

import { PageHeader, RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { StatusBadge } from "@/components/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { canCancel, formatRupiah, formatTime } from "@/lib/booking";
import { myBookingsQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_client/riwayat")({
  head: () => ({
    meta: pageMeta(
      "Riwayat Booking",
      "Lihat riwayat dan status booking servis motor Anda di BengkelKu.",
      { noindex: true },
    ),
  }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(myBookingsQuery(context.session.userId)),
  component: RiwayatPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  pendingComponent: RoutePending,
});

function RiwayatPage() {
  const { session } = Route.useRouteContext();
  const { data: bookings } = useSuspenseQuery(myBookingsQuery(session.userId));
  const queryClient = useQueryClient();

  const cancel = useMutation({
    mutationFn: async (bookingId: string) => {
      const { data, error } = await supabase
        .from("bookings")
        .update({ status: "dibatalkan" })
        .eq("id", bookingId)
        .eq("status", "menunggu")
        .select("id");
      if (error) throw error;
      if (data.length === 0) throw new Error("Booking sudah tidak berstatus Menunggu");
    },
    onSuccess: () => {
      toast.success("Booking dibatalkan.");
    },
    onError: () => {
      toast.error("Booking tidak bisa dibatalkan karena statusnya sudah berubah.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["bookings"] }),
  });

  const newBooking = (
    <Button asChild>
      <Link to="/booking">
        <CalendarPlus aria-hidden="true" />
        Booking Baru
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Riwayat Booking"
        description="Semua booking Anda beserta statusnya."
        action={newBooking}
      />
      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
          <p className="font-semibold">Belum ada booking.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Jadwalkan servis pertama Anda sekarang.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {bookings.map((booking) => (
            <li
              key={booking.id}
              className="rounded-2xl border bg-card p-5 shadow-soft"
              data-testid="booking-item"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold">{booking.service_name}</h2>
                  <p className="font-display text-base font-bold text-primary">
                    {formatRupiah(booking.price)}
                  </p>
                </div>
                <StatusBadge status={booking.status} />
              </div>
              <dl className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <Bike className="size-4 shrink-0" aria-hidden="true" />
                  <dt className="sr-only">Motor</dt>
                  <dd className="min-w-0 truncate">
                    {booking.motorcycle} · <span className="font-semibold">{booking.plate}</span>
                  </dd>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                  <dt className="sr-only">Tanggal</dt>
                  <dd>{format(parseISO(booking.booking_date), "EEEE, d MMM yyyy", { locale: localeId })}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="size-4 shrink-0" aria-hidden="true" />
                  <dt className="sr-only">Jam</dt>
                  <dd>Pukul {formatTime(booking.booking_time)}</dd>
                </div>
              </dl>
              {canCancel(booking.status) ? (
                <div className="mt-4 flex justify-end border-t pt-4">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm" disabled={cancel.isPending}>
                        Batalkan Booking
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Batalkan booking ini?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {booking.service_name} untuk {booking.motorcycle} ({booking.plate}) akan
                          dibatalkan dan tidak bisa dikembalikan.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Kembali</AlertDialogCancel>
                        <AlertDialogAction onClick={() => cancel.mutate(booking.id)}>
                          Ya, batalkan
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
