import { useTranslation } from 'react-i18next';

import { daysSince } from '@/lib/next-routine';

/** « Aujourd'hui », « Hier », « Il y a 5 jours », puis la date au-delà d'un mois. */
export function useAgo(now: number) {
  const { t, i18n } = useTranslation();
  return (at: number | string) => {
    const date = new Date(at);
    const days = daysSince(date.getTime(), new Date(now));
    if (days === 0) return t('ago.today');
    if (days === 1) return t('ago.yesterday');
    if (days <= 31) return t('ago.days', { count: days });
    const sameYear = date.getFullYear() === new Date(now).getFullYear();
    return new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) }).format(date);
  };
}
