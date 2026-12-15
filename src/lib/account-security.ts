import { z } from "zod";
export const accountDeletionSchema = z.object({
 accepted: z.literal(true), confirmation: z.literal("ELIMINA"), password: z.string().min(1).max(1024),
});

export const passwordChangeSchema = z.object({ currentPassword: z.string().min(1).max(1024), newPassword: z.string().min(8).max(1024) });
