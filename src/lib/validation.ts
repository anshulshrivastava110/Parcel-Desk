import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

const requiredText = (message: string, max: number) =>
  z.string({ required_error: message }).trim().min(1, message).max(max);

export const parcelSchema = z.object({
  itemName: requiredText("Please write what the item is", 200),
  quantity: z.coerce
    .number({ invalid_type_error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10000),
  sender: requiredText("Please write where it came from", 200),
  recipient: requiredText("Please write who it is for", 200),
  courier: optionalText(100),
  trackingNumber: optionalText(100),
  project: optionalText(200),
  notes: optionalText(2000),
});

export type ParcelInput = z.infer<typeof parcelSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password").max(200),
});

const password = z.string().min(8, "Password must be at least 8 characters").max(200);

export const createUserSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password,
  role: z.enum(["ADMIN", "LOGISTICS"]),
});

export const updateUserSchema = z
  .object({
    active: z.boolean().optional(),
    password: password.optional(),
    name: z.string().trim().min(1, "Enter a name").max(100).optional(),
    email: z.string().trim().toLowerCase().email("Enter a valid email").optional(),
    role: z.enum(["ADMIN", "LOGISTICS"]).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to update");

export const deleteParcelsSchema = z.object({
  ids: z.array(z.string().min(1).max(64)).min(1).max(500),
});

export const changeOwnPasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password").max(200), newPassword: password })
  .refine((v) => v.currentPassword !== v.newPassword, { message: "Choose a password different from the current one", path: ["newPassword"] });
