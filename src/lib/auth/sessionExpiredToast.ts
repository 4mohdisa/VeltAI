// The one sign in message for an expired session.
import type { ToastInput } from '@/components/display/toastStore';
import i18n from '@/lib/i18n';

export const sessionExpiredToast = (): ToastInput => ({ message: i18n.t('onboarding.sessionExpired'), tone: 'info' });
