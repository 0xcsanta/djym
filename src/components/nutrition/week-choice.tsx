import { useTranslation } from 'react-i18next';

import { TextTabs } from '@/components/ui/tabs';

/** Cette semaine / semaine prochaine. */
export function WeekChoice({ next, onChange }: { next: boolean; onChange: (next: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <TextTabs
      items={[
        { key: 'this', label: t('nutrition.plan.thisWeek') },
        { key: 'next', label: t('nutrition.plan.nextWeek') },
      ]}
      value={next ? 'next' : 'this'}
      onChange={(k) => onChange(k === 'next')}
    />
  );
}
