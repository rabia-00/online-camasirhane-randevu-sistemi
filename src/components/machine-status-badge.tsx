import {
  CalendarClock,
  CircleCheck,
  WashingMachine,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

const machineStatuses = {
  AVAILABLE: {
    label: "Boş",
    Icon: CircleCheck,
    className:
      "border-green-700 bg-green-50 text-green-900 dark:border-green-400 dark:bg-green-950 dark:text-green-100",
  },
  IN_USE: {
    label: "Kullanımda",
    Icon: WashingMachine,
    className:
      "border-blue-700 bg-blue-50 text-blue-900 dark:border-blue-400 dark:bg-blue-950 dark:text-blue-100",
  },
  RESERVED: {
    label: "Rezerve",
    Icon: CalendarClock,
    className:
      "border-amber-700 bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-100",
  },
  MAINTENANCE: {
    label: "Bakımda",
    Icon: Wrench,
    className:
      "border-slate-600 bg-slate-100 text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100",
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
