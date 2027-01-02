import type { AuthError } from '@supabase/supabase-js';

/** Clé i18n (auth.errors.*) pour une erreur Supabase Auth. */
export function authErrorKey(error: AuthError | Error | null | undefined): string {
  const code = (error as AuthError | undefined)?.code;
  switch (code) {
    case 'invalid_credentials':
      return 'auth.errors.invalidCredentials';
    case 'email_not_confirmed':
      return 'auth.errors.emailNotConfirmed';
    case 'user_already_exists':
    case 'email_exists':
      return 'auth.errors.userExists';
    case 'weak_password':
      return 'auth.errors.weakPassword';
    case 'otp_expired':
      return 'auth.errors.codeInvalid';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'auth.errors.rateLimit';
    case 'email_address_invalid':
    case 'validation_failed':
      return 'auth.errors.emailInvalid';
    case 'email_address_not_authorized':
      return 'auth.errors.emailNotAuthorized';
    case 'captcha_failed':
      return 'auth.errors.captcha';
    case 'same_password':
      return 'auth.errors.samePassword';
    default:
      return 'auth.errors.generic';
  }
}

export const PASSWORD_MIN_LENGTH = 8;
export const OTP_LENGTH = 6;
export const RESEND_COOLDOWN_SECONDS = 60;

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
