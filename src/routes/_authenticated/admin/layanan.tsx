import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader, RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { fieldErrors, formatDuration, formatRupiah, serviceSchema } from "@/lib/booking";
import { servicesQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/layanan")({
  head: () => ({
    meta: pageMeta("Kelola Layanan", "Tambah atau hapus layanan servis yang ditawarkan bengkel.", {
      noindex: true,
    }),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  component: KelolaLayananPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  pendingComponent: RoutePending,
});

const EMPTY_FORM = { name: "", description: "", price: "", duration: "" };

function FieldError({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <p className="text-xs font-medium text-destructive" role="alert">
      {message}
    </p>
  );
}

function KelolaLayananPage() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const add = useMutation({
    mutationFn: async (input: {
      name: string;
      description: string;
      price: number;
      durationMinutes: number;
    }) => {
      const { error } = await supabase.from("services").insert({
        name: input.name,
        description: input.description,
        price: input.price,
        duration_minutes: input.durationMinutes,
      });
      if (error) throw error;
    },
    onSuccess: async (_data, input) => {
      await queryClient.invalidateQueries({ queryKey: ["services"] });
      toast.success(`Layanan "${input.name}" ditambahkan.`);
      setForm(EMPTY_FORM);
      setOpen(false);
    },
    onError: () => {
      toast.error("Layanan gagal ditambahkan. Coba lagi.");
    },
  });

  const remove = useMutation({
    mutationFn: async (service: { id: string; name: string }) => {
      const { error } = await supabase.from("services").delete().eq("id", service.id);
      if (error) throw error;
    },
    onSuccess: (_data, service) => {
      toast.success(`Layanan "${service.name}" dihapus.`);
    },
    onError: () => {
      toast.error("Layanan gagal dihapus. Coba lagi.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = serviceSchema.safeParse({
      name: form.name,
      description: form.description,
      price: form.price.trim() === "" ? Number.NaN : Number(form.price),
      durationMinutes: form.duration.trim() === "" ? Number.NaN : Number(form.duration),
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    add.mutate(parsed.data);
  }

  const addDialog = (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setErrors({});
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden="true" />
          Tambah Layanan
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah Layanan</DialogTitle>
          <DialogDescription>Layanan baru langsung tampil di halaman client.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="svc-name">Nama layanan</Label>
            <Input
              id="svc-name"
              maxLength={60}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              aria-invalid={Boolean(errors["name"])}
            />
            <FieldError message={errors["name"]} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="svc-desc">Deskripsi</Label>
            <Textarea
              id="svc-desc"
              rows={3}
              maxLength={200}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              aria-invalid={Boolean(errors["description"])}
            />
            <FieldError message={errors["description"]} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="svc-price">Harga (Rp)</Label>
              <Input
                id="svc-price"
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                aria-invalid={Boolean(errors["price"])}
              />
              <FieldError message={errors["price"]} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="svc-duration">Durasi (menit)</Label>
              <Input
                id="svc-duration"
                type="number"
                inputMode="numeric"
                min={5}
                step={5}
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                aria-invalid={Boolean(errors["durationMinutes"])}
              />
              <FieldError message={errors["durationMinutes"]} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={add.isPending}>
              {add.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Simpan Layanan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  return (
    <>
      <PageHeader
        title="Kelola Layanan"
        description="Atur daftar servis yang bisa dibooking pelanggan."
        action={addDialog}
      />
      {services.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
          <p className="font-semibold">Belum ada layanan.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tambahkan layanan pertama agar pelanggan bisa booking.
          </p>
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-soft">
          {services.map((service) => (
            <li
              key={service.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4 sm:p-5"
              data-testid="service-row"
            >
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold">{service.name}</h2>
                <p className="line-clamp-2 text-sm text-muted-foreground">{service.description}</p>
                <p className="mt-1.5 text-sm">
                  <span className="font-display font-bold text-primary">
                    {formatRupiah(service.price)}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {formatDuration(service.duration_minutes)}
                  </span>
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Hapus layanan ${service.name}`}
                    disabled={remove.isPending}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Hapus layanan "{service.name}"?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Layanan tidak bisa dibooking lagi. Riwayat booking yang sudah ada tetap
                      tersimpan.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Batal</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => remove.mutate({ id: service.id, name: service.name })}
                    >
                      Ya, hapus
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
