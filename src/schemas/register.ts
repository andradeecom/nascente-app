import { apiOrigin } from '@/lib/api-config';
import { z } from 'zod';
import { translate } from '@/i18n';

export const createRegisterSchema = () =>
  z
    .object({
      firstName: z.string().min(1, translate('validation.firstNameRequired')),
      lastName: z.string().min(1, translate('validation.lastNameRequired')),
      email: z.string().min(1, translate('validation.emailRequired')).email(translate('validation.emailInvalid')),
      password: z
        .string()
        .min(1, translate('validation.passwordRequired'))
        .min(apiOrigin() ? 8 : 6, translate('validation.passwordMinLength', { count: apiOrigin() ? 8 : 6 })),
      confirmPassword: z.string().min(1, translate('validation.confirmPasswordRequired')),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: translate('validation.passwordsDontMatch'),
      path: ['confirmPassword'],
    });

export type RegisterFormData = z.infer<ReturnType<typeof createRegisterSchema>>;
