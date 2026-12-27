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
});

export const createMachineSchema = machineDetailsSchema;

export const updateMachineSchema = machineDetailsSchema.extend({
  id: z.string().min(1, "Makine bilgisi eksik."),
  status: z.enum(["ACTIVE", "MAINTENANCE", "OUT_OF_ORDER", "OUT_OF_SERVICE"], {
    error: "Makine durumunu seçin.",
  }),
});

export type MachineActionState = {
  error?: string;
  success?: string;
};
