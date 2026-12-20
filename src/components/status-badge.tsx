import { STATUS_LABEL, type BookingStatus } from "@/lib/booking";
import { cn } from "@/lib/utils";

const STYLES: Record<BookingStatus, string> = {
  menunggu: "bg-waiting/12 text-waiting border-waiting/25",
  dikerjakan: "bg-progress/10 text-progress border-progress/25",
  selesai: "bg-done/10 text-done border-done/25",
  dibatalkan: "bg-cancelled/10 text-cancelled border-cancelled/25",
};

export function StatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        STYLES[status],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}
