import type { Status } from "@/lib/solutions";

const styles: Record<Status, string> = {
  Live: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "In use": "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "Ready to deploy": "bg-blue-50 text-blue-700 ring-blue-200",
  "In development": "bg-amber-50 text-amber-700 ring-amber-200",
  "Coming soon": "bg-slate-100 text-slate-600 ring-slate-200",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${styles[status]}`}>
      {status}
    </span>
  );
}
