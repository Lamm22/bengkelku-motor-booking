import { z } from "zod";

export const BOOKING_STATUSES = ["menunggu", "dikerjakan", "selesai", "dibatalkan"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const STATUS_LABEL: Record<BookingStatus, string> = {
  menunggu: "Menunggu",
  dikerjakan: "Dikerjakan",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export function isBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === "string" && (BOOKING_STATUSES as readonly string[]).includes(value);
}

/** Client hanya boleh membatalkan booking yang masih Menunggu. */
export function canCancel(status: BookingStatus): boolean {
  return status === "menunggu";
}

/** Jam buka bengkel: 08.00 – 16.00, tiap satu jam. */
export const TIME_SLOTS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
] as const;

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function formatRupiah(amount: number): string {
  return `Rp ${rupiah.format(amount)}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} menit`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} jam` : `${hours} jam ${rest} menit`;
}

/** "09:00:00" -> "09.00" */
export function formatTime(time: string): string {
  return time.slice(0, 5).replace(":", ".");
}

const EMAIL_DOMAIN = "bengkelku.local";

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

/** Login memakai username; di balik layar dipetakan ke alamat email sintetis. */
export function usernameToEmail(username: string): string {
  return `${normalizeUsername(username)}@${EMAIL_DOMAIN}`;
}

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username minimal 3 karakter")
  .max(20, "Username maksimal 20 karakter")
  .regex(/^[a-z0-9_]+$/, "Username hanya boleh huruf, angka, dan garis bawah");

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, "Password wajib diisi").max(72, "Password terlalu panjang"),
});

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(60, "Nama maksimal 60 karakter"),
  username: usernameSchema,
  password: z.string().min(8, "Password minimal 8 karakter").max(72, "Password terlalu panjang"),
});

export const bookingSchema = z.object({
  serviceId: z.string().uuid("Pilih layanan terlebih dahulu"),
  motorcycle: z
    .string()
    .trim()
    .min(2, "Isi merek dan tipe motor")
    .max(60, "Maksimal 60 karakter"),
  plate: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "Plat nomor minimal 3 karakter")
    .max(15, "Plat nomor maksimal 15 karakter")
    .regex(/^[A-Z0-9 ]+$/, "Plat nomor hanya huruf, angka, dan spasi"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal servis"),
  time: z.enum(TIME_SLOTS, "Pilih jam servis"),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(60, "Maksimal 60 karakter"),
  description: z.string().trim().max(200, "Maksimal 200 karakter"),
  price: z
    .number("Harga harus berupa angka")
    .int("Harga harus bilangan bulat")
    .min(0, "Harga tidak boleh negatif")
    .max(100_000_000, "Harga terlalu besar"),
  durationMinutes: z
    .number("Durasi harus berupa angka")
    .int("Durasi harus bilangan bulat")
    .min(5, "Durasi minimal 5 menit")
    .max(1440, "Durasi maksimal 24 jam"),
});

/** Ambil pesan error pertama per kolom dari hasil validasi zod. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
