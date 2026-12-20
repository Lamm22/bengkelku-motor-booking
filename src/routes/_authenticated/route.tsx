import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { accountQuery } from "@/lib/queries";

// Sesi tersimpan di browser, jadi gerbang ini hanya berjalan di sisi klien.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw redirect({ to: "/auth" });
    }
    const session = await context.queryClient.ensureQueryData(accountQuery(data.user.id));
    return { session };
  },
  component: () => <Outlet />,
});
