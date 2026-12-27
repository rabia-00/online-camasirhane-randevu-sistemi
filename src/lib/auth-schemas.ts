import { z } from "zod";

const passwordSchema = z
  .string()
  .min(4, "Parola en az 4 karakter olmalıdır.")
  .refine(
    (password) => new TextEncoder().encode(password).length <= 72,
    "Parola en fazla 72 bayt olabilir.",
  );

const emailSchema = z
  .string()
  .trim()
  .email("Geçerli bir e-posta adresi girin.")
  .max(254, "E-posta adresi çok uzun.")
  .transform((email) => email.toLowerCase());

const blockNumberSchema = z
  .string()
  .trim()
  .min(1, "Blok bilgisini girin.")
  .max(20, "Blok bilgisi en fazla 20 karakter olabilir.");

const apartmentNumberSchema = z
  .string()
  .trim()
  .min(1, "Daire numarasını girin.")
  .max(20, "Daire numarası en fazla 20 karakter olabilir.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Parolanızı girin.")
    .refine(
      (password) => new TextEncoder().encode(password).length <= 72,
      "Parola geçersiz.",
    ),
  blockNumber: z.string().trim().max(20).optional(),
  apartmentNumber: z.string().trim().max(20).optional(),
});

export const registrationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Ad ve soyad en az 2 karakter olmalıdır.")
    .max(100, "Ad ve soyad en fazla 100 karakter olabilir."),
  email: emailSchema,
  password: passwordSchema,
  blockNumber: blockNumberSchema,
  apartmentNumber: apartmentNumberSchema,
});

export const passwordResetRequestSchema = z.object({
  email: emailSchema,
});

export const passwordResetSchema = z
  .object({
    token: z
      .string()
      .min(1, "Sıfırlama bağlantısı geçersiz.")
      .max(128, "Sıfırlama bağlantısı geçersiz."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Parolalar eşleşmiyor.",
    path: ["confirmPassword"],
  });
