import { usePathname, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useWakeLock } from '@/hooks/use-wake-lock';
import { useAuth } from '@/lib/auth-context';
import { localDay } from '@/lib/day';
import { AWAKE_MS, FORGOTTEN_MS, idleMs, lastSetAt } from '@/lib/workout-idle';
import { formatElapsed } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

/** Écrans où la question peut s'afficher : la séance et les trois onglets, jamais au milieu d'une autre tâche. */
const PLACES = ['/workout', '/train', '/nutrition', '/progress'];

/** « 19:42 » aujourd'hui, « mercredi 19:42 » cette semaine, « 12 déc. 19:42 » avant. */
function formatWhen(iso: string, now: number, lang: string): string {
  const d = new Date(iso);
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, o).format(d);
  const time = part({ hour: 'numeric', minute: '2-digit' });
  if (localDay(d) === localDay(new Date(now))) return time;
  return `${part(now - d.getTime() < 6 * 86400_000 ? { weekday: 'long' } : { day: 'numeric', month: 'short' })} ${time}`;
}

/** Séance en cours : garde l'écran allumé, et demande si elle est finie quand elle est restée ouverte des heures. */
export function WorkoutWatch() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const path = usePathname();
  const userId = useAuth().session?.user.id;
  const active = useWorkout((s) => (s.active && s.active.userId === userId ? s.active : null));
  const resting = useWorkout((s) => !!s.rest);
  const now = useNow(10_000, !!active);
  const idle = active ? idleMs(active, now) : 0;
  useWakeLock(!!active && (resting || idle < AWAKE_MS));

  const last = active ? lastSetAt(active) : null;
  const { finish, discard, keepGoing } = useWorkout.getState();
  const inWorkout = path === '/workout';

  // depuis la séance, c'est son écran qui passe au bilan
  const end = () => {
    if (active && last && finish(active.name, last).ok && !inWorkout) router.push('/workout-summary');
  };
  const resume = () => {
    keepGoing();
    if (!inWorkout) router.push('/workout');
  };

  return (
    <Sheet visible={!!active && idle >= FORGOTTEN_MS && PLACES.includes(path)} onClose={keepGoing} title={t('workout.forgotten.title')}>
      {active ? (
        <View style={styles.body}>
          <Text tone="ink2">
            {last
              ? t('workout.forgotten.body', {
                  name: active.name,
                  when: formatWhen(last, now, i18n.language),
                  time: formatElapsed(Date.parse(last) - Date.parse(active.startedAt)),
                })
              : t('workout.forgotten.empty', { name: active.name, when: formatWhen(active.startedAt, now, i18n.language) })}
          </Text>
          <View>
            {last ? (
              <Button label={t('workout.finishTitle')} onPress={end} />
            ) : (
              <Button variant="danger" label={t('workout.discard')} onPress={discard} />
            )}
            <Button variant="ghost" label={t('workout.keepGoing')} onPress={resume} />
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingTop: Spacing.one },
});
