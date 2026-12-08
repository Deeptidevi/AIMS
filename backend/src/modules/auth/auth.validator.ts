import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
  roleCode: z.string().trim().min(1).optional(),
});

export const switchProfileSchema = z
  .object({
    roleId: z.string().trim().min(1).optional(),
    roleCode: z.string().trim().min(1).optional(),
  })
  .refine((data) => Boolean(data.roleId || data.roleCode), {
    message: "Either roleId or roleCode must be provided",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters")
      .max(128, "New password is too long"),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must differ from current password",
    path: ["newPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type SwitchProfileInput = z.infer<typeof switchProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
