import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SettingsArt } from '@/components/profile/settings-art';
import { Row, Rows, Switch } from '@/components/ui/list';
import { pushSupport } from '@/lib/push';
import { fetchWeeklyPush, setWeeklyPush } from '@/lib/weekly-push';

/** Interrupteur « me prévenir le lundi ». Absent si l'appareil ne peut pas recevoir de notification. */
export function WeeklyPushRow({ userId }: { userId: string | undefined }) {
  const { t } = useTranslation();
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const support = pushSupport();

  useEffect(() => {
    if (!userId || support !== 'ok') return;
    let alive = true;
    void fetchWeeklyPush(userId).then((v) => alive && setOn(v));
    return () => {
      alive = false;
    };
  }, [userId, support]);

  // iPhone hors de l'écran d'accueil, ou notifications bloquées : on dit quoi faire
  if (support === 'install' || support === 'denied') 
    return (
      <Rows card>
        <Row leading={<SettingsArt name="bell" size={34} />} label={t('reminders.weekly')} hint={t(`reminders.support.${support}`)} />
      </Rows>
    );
  if (!userId || support !== 'ok' || on === null) return null;

  const toggle = async () => {
    setBusy(true);
    setError(null);
    const res = await setWeeklyPush(userId, !on);
    setBusy(false);
    if (res === 'ok') setOn(!on);
    else setError(t(res === 'denied' ? 'reminders.denied' : 'reminders.error'));
  };
  return (
    <Rows card>
      <Row
        leading={<SettingsArt name="bell" size={34} />}
        label={t('reminders.weekly')}
        hint={error ?? t('reminders.weeklyHint')}
        role="switch"
        checked={on}
        busy={busy}
        trailing={<Switch on={on} />}
        onPress={toggle}
      />
    </Rows>
  );
}
