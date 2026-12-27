import { CircleCheck, CircleX, Wrench, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

const machineStatuses = {
  ACTIVE: {
    label: "Kullanıma açık",
    Icon: CircleCheck,
    className:
      "border-green-700 bg-green-50 text-green-900 dark:border-green-400 dark:bg-green-950 dark:text-green-100",
  },
  MAINTENANCE: {
    label: "Bakımda",
    Icon: Wrench,
    className:
      "border-slate-600 bg-slate-100 text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100",
  },
  OUT_OF_ORDER: {
    label: "Arızalı",
    Icon: CircleX,
    className:
      "border-red-700 bg-red-50 text-red-900 dark:border-red-400 dark:bg-red-950 dark:text-red-100",
  },
  OUT_OF_SERVICE: {
    label: "Arıza bildirildi",
    Icon: CircleX,
    className:
      "border-red-700 bg-red-50 text-red-900 dark:border-red-400 dark:bg-red-950 dark:text-red-100",
  },
} satisfies Record<
  string,
  { label: string; Icon: LucideIcon; className: string }
>;

export type MachineDisplayStatus = keyof typeof machineStatuses;

export function MachineStatusBadge({
  status,
}: {
  status: MachineDisplayStatus;
}) {
  const { label, Icon, className } = machineStatuses[status];

  return (
    <Badge
      aria-label={`Makine durumu: ${label}`}
      className={`gap-1.5 border ${className}`}
      role="status"
      variant="outline"
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      <span>{label}</span>
    </Badge>
  );
}
