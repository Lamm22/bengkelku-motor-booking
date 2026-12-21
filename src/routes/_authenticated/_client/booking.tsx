import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { CalendarIcon, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader, RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  bookingSchema,
  fieldErrors,
  formatDuration,
  formatRupiah,
  formatTime,
  TIME_SLOTS,
} from "@/lib/booking";
import { servicesQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_client/booking")({
  validateSearch: (search: Record<string, unknown>): { layanan?: string } => {
    const value = search["layanan"];
    return typeof value === "string" && value.length > 0 ? { layanan: value } : {};
  },
  head: () => ({
    meta: pageMeta(
      "Booking Servis",
      "Booking servis motor di BengkelKu: pilih layanan, isi data motor, tentukan tanggal dan jam.",
      { noindex: true },
    ),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  component: BookingPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  pendingComponent: RoutePending,
});

function FieldError({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <p className="text-xs font-medium text-destructive" role="alert">
      {message}
    </p>
  );
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function BookingPage() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { layanan } = Route.useSearch();
  const { session } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [serviceId, setServiceId] = useState(
    services.some((s) => s.id === layanan) ? (layanan ?? "") : "",
  );
  const [motorcycle, setMotorcycle] = useState("");
  const [plate, setPlate] = useState("");
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [time, setTime] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function clearError(key: string) {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  const selected = services.find((s) => s.id === serviceId);
  const today = startOfToday();
  const isToday = date?.getTime() === today.getTime();
  const nowSlot = format(new Date(), "HH:mm");

  const create = useMutation({
    mutationFn: async (input: {
      serviceId: string;
      motorcycle: string;
      plate: string;
      date: string;
      time: string;
    }) => {
      const { error } = await supabase.from("bookings").insert({
        user_id: session.userId,
        service_id: input.serviceId,
        motorcycle: input.motorcycle,
        plate: input.plate,
        booking_date: input.date,
        booking_time: input.time,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Booking berhasil dibuat. Status: Menunggu.");
      await navigate({ to: "/riwayat" });
    },
    onError: () => {
      toast.error("Booking gagal disimpan. Periksa data Anda dan coba lagi.");
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = bookingSchema.safeParse({
      serviceId,
      motorcycle,
      plate,
      date: date ? format(date, "yyyy-MM-dd") : "",
      time,
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    if (isToday && parsed.data.time <= nowSlot) {
      setErrors({ time: "Jam ini sudah lewat. Pilih jam lain." });
      return;
    }
    setErrors({});
    create.mutate(parsed.data);
  }

  if (services.length === 0) {
    return (
      <>
        <PageHeader title="Booking Servis" description="Jadwalkan servis motor Anda." />
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
          <p className="font-semibold">Belum ada layanan yang bisa dibooking.</p>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Booking Servis"
        description="Isi data di bawah untuk menjadwalkan servis motor Anda."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 rounded-2xl border bg-card p-5 shadow-soft sm:p-7"
        >
          <div className="space-y-1.5">
            <Label htmlFor="service">Layanan</Label>
            <Select value={serviceId} onValueChange={(value) => {
                setServiceId(value);
                clearError("serviceId");
              }}>
              <SelectTrigger id="service" className="h-11" aria-invalid={Boolean(errors["serviceId"])}>
                <SelectValue placeholder="Pilih layanan" />
              </SelectTrigger>
              <SelectContent>
                {services.map((service) => (
                  <SelectItem key={service.id} value={service.id}>
                    {service.name} — {formatRupiah(service.price)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={errors["serviceId"]} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="motorcycle">Motor</Label>
              <Input
                id="motorcycle"
                className="h-11"
                placeholder="cth. Honda Beat 2021"
                maxLength={60}
                value={motorcycle}
                onChange={(e) => {
                  setMotorcycle(e.target.value);
                  clearError("motorcycle");
                }}
                aria-invalid={Boolean(errors["motorcycle"])}
              />
              <FieldError message={errors["motorcycle"]} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plate">Plat nomor</Label>
              <Input
                id="plate"
                className="h-11 uppercase placeholder:normal-case"
                placeholder="cth. DD 1234 AB"
                maxLength={15}
                value={plate}
                onChange={(e) => {
                  setPlate(e.target.value);
                  clearError("plate");
                }}
                aria-invalid={Boolean(errors["plate"])}
              />
              <FieldError message={errors["plate"]} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="date">Tanggal</Label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  type="button"
                  variant="outline"
                  className={cn(
                    "h-11 w-full justify-start font-normal",
                    !date && "text-muted-foreground",
                  )}
                  aria-invalid={Boolean(errors["date"])}
                >
                  <CalendarIcon aria-hidden="true" />
                  {date ? format(date, "EEEE, d MMMM yyyy", { locale: localeId }) : "Pilih tanggal"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  locale={localeId}
                  selected={date}
                  disabled={{ before: today }}
                  onSelect={(value) => {
                    setDate(value);
                    clearError("date");
                    setTime("");
                    setCalendarOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
            <FieldError message={errors["date"]} />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Jam</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Jam">
              {TIME_SLOTS.map((slot) => {
                const passed = isToday && slot <= nowSlot;
                const active = time === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={passed}
                    onClick={() => {
                      setTime(slot);
                      clearError("time");
                    }}
                    className={cn(
                      "h-10 cursor-pointer rounded-lg border text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-40",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background hover:border-primary hover:bg-accent",
                    )}
                  >
                    {formatTime(slot)}
                  </button>
                );
              })}
            </div>
            <FieldError message={errors["time"]} />
          </fieldset>

          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Button asChild variant="ghost">
              <Link to="/layanan">Batal</Link>
            </Button>
            <Button type="submit" size="lg" disabled={create.isPending}>
              {create.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Buat Booking
            </Button>
          </div>
        </form>

        <aside className="h-fit rounded-2xl bg-ink p-6 text-ink-foreground lg:sticky lg:top-28">
          <p className="text-xs font-semibold tracking-wide text-ink-foreground/60 uppercase">
            Ringkasan
          </p>
          {selected ? (
            <>
              <h2 className="mt-2 text-2xl font-extrabold">{selected.name}</h2>
              <p className="mt-1 text-sm text-ink-foreground/70">{selected.description}</p>
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-foreground/70">Pilih layanan untuk melihat rincian.</p>
          )}
          <dl className="mt-6 space-y-3 border-t border-ink-foreground/15 pt-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-foreground/60">Durasi</dt>
              <dd className="font-semibold">
                {selected ? formatDuration(selected.duration_minutes) : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-foreground/60">Jadwal</dt>
              <dd className="text-right font-semibold">
                {date ? format(date, "d MMM yyyy", { locale: localeId }) : "—"}
                {time ? `, ${formatTime(time)}` : ""}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-ink-foreground/15 pt-4">
              <dt className="text-ink-foreground/60">Biaya</dt>
              <dd className="font-display text-2xl font-extrabold text-primary-glow">
                {selected ? formatRupiah(selected.price) : "—"}
              </dd>
            </div>
          </dl>
          <p className="mt-5 text-xs text-ink-foreground/55">Pembayaran dilakukan di bengkel.</p>
        </aside>
      </div>
    </>
  );
}
