import { z } from "zod";

const roomPart = z
  .string()
  .trim()
  .min(1, "Blok ve oda bilgisi zorunludur.")
  .max(20, "Blok ve oda bilgisi en fazla 20 karakter olabilir.");

export const roomChangeRequestSchema = z.object({
  blockNumber: roomPart,
  apartmentNumber: roomPart,
});
