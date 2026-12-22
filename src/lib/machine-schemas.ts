import { z } from "zod";

const machineDetailsSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Makine kodu en az 2 karakter olmalıdır.")
    .max(30, "Makine kodu en fazla 30 karakter olabilir.")
    .regex(
      /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/,
      "Makine kodunda yalnızca harf, rakam, tire ve alt çizgi kullanın.",
    )
    .transform((code) => code.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, "Makine adı en az 2 karakter olmalıdır.")
    .max(100, "Makine adı en fazla 100 karakter olabilir."),
  type: z.enum(["WASHER", "DRYER"], {
    error: "Makine türünü seçin.",
  }),
  capacityKg: z.coerce
    .number()
    .int("Kapasite tam sayı olmalıdır.")
    .min(1, "Kapasite en az 1 kg olmalıdır.")
    .max(30, "Kapasite en fazla 30 kg olabilir."),
  durationMinutes: z.coerce
    .number()
    .int("Program süresi tam sayı olmalıdır.")
    .min(1, "Program süresi en az 1 dakika olmalıdır.")
    .max(480, "Program süresi en fazla 480 dakika olabilir."),
});

const optionalDateSchema = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.coerce.date().optional(),
);

export const createMachineSchema = machineDetailsSchema;

export const updateMachineSchema = machineDetailsSchema
  .extend({
    id: z.string().min(1, "Makine bilgisi eksik."),
    status: z.enum(["ACTIVE", "MAINTENANCE", "OUT_OF_ORDER"], {
      error: "Makine durumunu seçin.",
    }),
    maintenanceStart: optionalDateSchema,
    maintenanceEnd: optionalDateSchema,
  })
  .superRefine((machine, context) => {
    if (machine.status !== "MAINTENANCE") {
      return;
    }

    if (!machine.maintenanceStart || !machine.maintenanceEnd) {
      context.addIssue({
        code: "custom",
        message:
          "Bakım çakışmalarını kontrol etmek için başlangıç ve bitiş girin.",
        path: ["maintenanceStart"],
      });
      return;
    }

    if (machine.maintenanceEnd <= machine.maintenanceStart) {
      context.addIssue({
        code: "custom",
        message: "Bakım bitişi başlangıçtan sonra olmalıdır.",
        path: ["maintenanceEnd"],
      });
    }
  });

export type MachineActionState = {
  error?: string;
  success?: string;
  reservations?: {
    id: string;
    userName: string;
    startTime: string;
    endTime: string;
  }[];
};
