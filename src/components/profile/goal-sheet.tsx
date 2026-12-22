import { useTranslation } from 'react-i18next';

import { Sheet, SheetAction } from '@/components/ui/sheet';
import { usePrefs } from '@/lib/prefs';

/** Combien de séances par semaine : autant de disques sur la barre de l'accueil. */
export function GoalSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const goal = usePrefs((s) => s.weeklyGoal);
  return (
    <Sheet visible={visible} onClose={onClose} title={t('home.goalSheet')}>
      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
        <SheetAction
          key={n}
          label={t('today.goalOption', { count: n })}
          selected={goal === n}
          onPress={() => {
            usePrefs.getState().setWeeklyGoal(n);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}
