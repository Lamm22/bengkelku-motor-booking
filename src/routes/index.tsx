import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, ClipboardList, Wrench } from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: pageMeta(
      "Booking Servis Motor Tanpa Antre",
      "BengkelKu memudahkan booking servis motor: pilih layanan, tentukan tanggal dan jam, lalu pantau statusnya dari ponsel.",
    ),
  }),
  component: Index,
});

const STEPS = [
  {
    icon: Wrench,
    title: "Pilih layanan",
    text: "Lihat daftar servis lengkap dengan harga dan perkiraan durasi pengerjaan.",
  },
  {
    icon: CalendarCheck,
    title: "Tentukan jadwal",
    text: "Isi data motor dan plat nomor, lalu pilih tanggal dan jam yang cocok.",
  },
  {
    icon: ClipboardList,
    title: "Pantau status",
    text: "Cek riwayat booking kapan saja, dari Menunggu sampai Selesai.",
  },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <div className="hazard-stripes h-1.5" aria-hidden="true" />
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <Button asChild variant="outline" size="sm">
          <Link to="/auth">Masuk</Link>
        </Button>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="relative mt-4 overflow-hidden rounded-3xl bg-ink px-6 py-14 text-ink-foreground sm:px-12 sm:py-20">
          <div
            className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-primary/40 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/20 px-3 py-1 text-xs font-semibold tracking-wide uppercase">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              Buka setiap hari 08.00 – 16.00
            </p>
            <h1 className="mt-6 text-4xl leading-[1.05] font-extrabold sm:text-6xl">
              Servis motor <span className="text-primary-glow">tanpa antre.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-ink-foreground/75 sm:text-lg">
              Booking servis di BengkelKu cukup dari ponsel. Datang sesuai jadwal, motor langsung
              dikerjakan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-gradient-primary shadow-glow">
                <Link to="/auth">
                  Booking Sekarang
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="cara-kerja">
          <h2 id="cara-kerja" className="text-2xl font-extrabold sm:text-3xl">
            Tiga langkah, beres.
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-2xl border bg-card p-6 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <step.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-3xl font-extrabold text-border">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold">{step.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        © BengkelKu — Booking servis motor.
      </footer>
    </div>
  );
}
