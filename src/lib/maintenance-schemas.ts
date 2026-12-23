import { z } from "zod";

export const maintenanceReportSchema = z.object({
  machineId: z.string().trim().min(1, "Makine seçimi geçersiz.").max(64),
  category: z.enum(
    ["WATER_NOT_FILLING", "NOT_SPINNING", "DOOR_LOCK_FAILURE", "NOT_DRYING"],
    { error: "Arıza kategorisini seçin." },
  ),
  severity: z.enum(["NON_CRITICAL", "CRITICAL"], {
    error: "Arıza önceliğini seçin.",
  }),
  description: z
    .string()
    .trim()
    .min(10, "Açıklama en az 10 karakter olmalıdır.")
    .max(1000, "Açıklama en fazla 1000 karakter olabilir."),
});

export const maintenanceReportStatusSchema = z.object({
  reportId: z
    .string()
    .trim()
    .min(1, "Arıza bildirimi seçimi geçersiz.")
    .max(64),
  status: z.enum(["IN_PROGRESS", "RESOLVED"], {
    error: "Arıza durumu geçersiz.",
  }),
});

export type MaintenanceReportRequest = z.infer<typeof maintenanceReportSchema>;

export type MaintenanceActionState = {
  error?: string;
  success?: string;
  relocatedReservations?: number;
  cancelledReservations?: number;
};

export const maintenanceCategoryLabels = {
  UNSPECIFIED: "Belirtilmemiş",
  WATER_NOT_FILLING: "Su almıyor",
  NOT_SPINNING: "Sıkmıyor",
  DOOR_LOCK_FAILURE: "Kapak kilidi",
  NOT_DRYING: "Kurutmuyor",
} as const;

export const maintenanceCategoryOptions = [
  {
    value: "WATER_NOT_FILLING",
    label: maintenanceCategoryLabels.WATER_NOT_FILLING,
  },
  { value: "NOT_SPINNING", label: maintenanceCategoryLabels.NOT_SPINNING },
  {
    value: "DOOR_LOCK_FAILURE",
    label: maintenanceCategoryLabels.DOOR_LOCK_FAILURE,
  },
  { value: "NOT_DRYING", label: maintenanceCategoryLabels.NOT_DRYING },
] as const;
