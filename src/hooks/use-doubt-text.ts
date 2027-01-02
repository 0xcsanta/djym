import { useTranslation } from 'react-i18next';

import { useWeight } from '@/hooks/use-weight';
import type { Doubt } from '@/lib/set-doubt';
import { formatNumber } from '@/lib/workout-math';
import type { Field } from '@/lib/workout-store';

/** « 800 kg, c'est bien ça ? », et le libellé du bouton qui confirme. */
export function useDoubtText() {
  const { t, i18n } = useTranslation();
  const weight = useWeight();
  const text = (field: Field, v: number) =>
    field === 'weight'
      ? weight.text(v)
      : field === 'reps'
        ? t('report.reps', { count: v })
        : `${formatNumber(v, i18n.language)} ${{ seconds: 's', minutes: 'min', km: 'km' }[field]}`;
  return (d: Doubt) => ({
    message:
      d.max !== null
        ? t('workout.doubt.max', { max: text(d.field, d.max) })
        : [t('workout.doubt.ask', { value: text(d.field, d.value) }), d.best ? t('workout.doubt.best', { value: text(d.field, d.best) }) : null]
            .filter(Boolean)
            .join(' '),
    confirm: d.max === null ? t('workout.doubt.confirm', { value: text(d.field, d.value) }) : null,
  });
}
