import { z } from 'zod';
import { es } from '../../i18n/es';

const t = es.auth.errors;

/** Las tres reglas de la contraseña, sueltas para poder pintarlas mientras se escribe. */
export const passwordRules = [
  { label: es.auth.ruleLength, test: (value: string) => value.length >= 8 },
  { label: es.auth.ruleNumber, test: (value: string) => /\d/.test(value) },
  { label: es.auth.ruleUpper, test: (value: string) => /\p{Lu}/u.test(value) },
] as const;

const email = z.string().trim().pipe(z.email(t.email));
const newPassword = z
  .string()
  .refine(
    (value) => passwordRules.every((rule) => rule.test(value)),
    t.weakPassword
  );

export const loginSchema = z.object({
  email,
  // Al entrar no se repiten las reglas: basta con que no este vacia
  password: z.string().min(1, t.passwordRequired),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, t.name),
  email,
  password: newPassword,
  gdprConsent: z.boolean().refine((accepted) => accepted, t.consent),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ newPassword, repeat: z.string() })
  .refine((data) => data.newPassword === data.repeat, {
    path: ['repeat'],
    message: t.repeat,
  });
