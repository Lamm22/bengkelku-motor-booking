import { describe, expect, it } from "vitest";

import {
  bookingSchema,
  canCancel,
  formatDuration,
  formatRupiah,
  usernameToEmail,
} from "@/lib/booking";

describe("aturan booking", () => {
  it("client hanya bisa membatalkan booking yang masih Menunggu", () => {
    expect(canCancel("menunggu")).toBe(true);
    expect(canCancel("dikerjakan")).toBe(false);
    expect(canCancel("selesai")).toBe(false);
    expect(canCancel("dibatalkan")).toBe(false);
  });

  it("booking wajib punya layanan, motor, plat, tanggal, dan jam", () => {
    const valid = {
      serviceId: "11111111-0000-0000-0000-000000000001",
      motorcycle: "Honda Beat",
      plate: "dd 1234 ab",
      date: "2026-12-22",
      time: "09:00",
    };
    const parsed = bookingSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.plate).toBe("DD 1234 AB");
    expect(bookingSchema.safeParse({ ...valid, serviceId: "" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...valid, plate: "" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...valid, date: "" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...valid, time: "07:00" }).success).toBe(false);
  });

  it("login username dipetakan ke satu alamat yang konsisten", () => {
    expect(usernameToEmail(" Budi ")).toBe("budi@bengkelku.local");
  });

  it("harga dan durasi ditampilkan dalam format Indonesia", () => {
    expect(formatRupiah(250000)).toBe("Rp 250.000");
    expect(formatDuration(45)).toBe("45 menit");
    expect(formatDuration(180)).toBe("3 jam");
    expect(formatDuration(90)).toBe("1 jam 30 menit");
  });
});
