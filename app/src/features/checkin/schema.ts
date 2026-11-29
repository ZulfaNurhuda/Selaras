import { z } from 'zod';

export const checkinSchema = z.object({
  mood: z.number().int().min(1).max(5),
  energy: z.number().int().min(1).max(5),
  sleep: z.number().int().min(1).max(5),
  stress: z.number().int().min(1).max(5),
  note: z.string().max(280).optional(),
});
export type CheckinForm = z.infer<typeof checkinSchema>;
