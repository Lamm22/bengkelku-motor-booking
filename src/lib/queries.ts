import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { BookingStatus } from "@/lib/booking";

export const PAGE_SIZE = 10;

export type AppRole = "admin" | "client";

export interface SessionInfo {
  userId: string;
  role: AppRole;
  username: string;
  fullName: string;
}

export const accountQuery = (userId: string) =>
  queryOptions({
    queryKey: ["account", userId],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<SessionInfo> => {
      const [roles, profile] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", userId),
        supabase.from("profiles").select("username, full_name").eq("id", userId).maybeSingle(),
      ]);
      if (roles.error) throw roles.error;
      if (profile.error) throw profile.error;
      const role: AppRole = roles.data.some((r) => r.role === "admin") ? "admin" : "client";
      return {
        userId,
        role,
        username: profile.data?.username ?? "",
        fullName: profile.data?.full_name ?? profile.data?.username ?? "Pengguna",
      };
    },
  });

export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .order("price", { ascending: true })
      .order("id");
    if (error) throw error;
    return data;
  },
});

export const myBookingsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["bookings", "mine", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

export const adminBookingsQuery = (status: BookingStatus | "semua", page: number) =>
  queryOptions({
    queryKey: ["bookings", "admin", status, page],
    queryFn: async () => {
      const from = (page - 1) * PAGE_SIZE;
      let query = supabase
        .from("bookings")
        .select("*, profiles(full_name, username)", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, from + PAGE_SIZE - 1);
      if (status !== "semua") query = query.eq("status", status);
      const { data, error, count } = await query;
      if (error) throw error;
      return { rows: data, count: count ?? 0 };
    },
  });

export const recentBookingsQuery = queryOptions({
  queryKey: ["bookings", "recent"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select("*, profiles(full_name, username)")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(5);
    if (error) throw error;
    return data;
  },
});

export const statsQuery = queryOptions({
  queryKey: ["bookings", "stats"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("booking_stats");
    if (error) throw error;
    const row = data[0];
    return {
      total: Number(row?.total ?? 0),
      menunggu: Number(row?.menunggu ?? 0),
      dikerjakan: Number(row?.dikerjakan ?? 0),
      selesai: Number(row?.selesai ?? 0),
      dibatalkan: Number(row?.dibatalkan ?? 0),
      pendapatan: Number(row?.pendapatan ?? 0),
    };
  },
});
