import { z } from 'zod';

import { strings } from '../../strings';

export const loginSchema = z.object({
  email: z.string().min(1, strings.auth.emailInvalid).email(strings.auth.emailInvalid),
  password: z.string().min(1, strings.auth.passwordRequired),
});
export type LoginForm = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  email: z.string().min(1, strings.auth.emailInvalid).email(strings.auth.emailInvalid),
  password: z.string().min(10, strings.auth.passwordTooShort).max(128),
  displayName: z.string().min(1, strings.auth.nameRequired).max(50),
});
export type RegisterForm = z.infer<typeof registerSchema>;
