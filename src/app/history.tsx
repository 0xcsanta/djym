import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useKnownWorkouts } from '@/hooks/use-known-workouts';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { useAuth } from '@/lib/auth-context';
import { deleteWorkout, fetchWorkouts, formatMinutes, workoutMinutes, workoutVolume, type LoggedWorkout } from '@/lib/feed';
import { useWorkout } from '@/lib/workout-store';

const PAGE = 20;

/** Toutes les séances, la plus récente d'abord, rangées par mois. */
export default function HistoryScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const theme = useTheme();
  const weight = useWeight();
  const router = useRouter();
  const back = useBack('/progress');
  const userId = useAuth().session?.user.id;
  const pending = useWorkout((s) => s.pending.filter((p) => p.userId === userId).length);
  const [loaded, setList] = useState<LoggedWorkout[] | null>(null);
  const cached = useKnownWorkouts(userId);
  // celles gardées sur l'appareil en attendant le serveur, ou sans réseau
  const list = loaded ?? cached;
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const limit = useRef(PAGE);

  const load = useCallback(async () => {
    const res = await fetchWorkouts({ limit: limit.current });
    setFailed(!res);
    if (res) setList(res);
  }, []);
  // relu à chaque retour : une séance a pu être supprimée depuis sa fiche
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const more = async () => {
    setBusy(true);
    limit.current += PAGE;
    await load();
    setBusy(false);
  };

  const remove = async (w: LoggedWorkout) => {
    if (!(await deleteWorkout(w.id))) return false;
    setList((list ?? []).filter((x) => x.id !== w.id));
    // records et « dernière fois » recalculés sans cette séance
    void useWorkout.getState().loadHistory(w.workout_exercises.map((e) => e.exercise_id));
    void load();
    return true;
  };

  const months: { key: string; title: string; items: LoggedWorkout[] }[] = [];
  for (const w of list ?? []) {
    const d = new Date(w.started_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (months[months.length - 1]?.key !== key) {
      const title = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(d);
      months.push({ key, title: title.charAt(0).toUpperCase() + title.slice(1), items: [] });
    }
    months[months.length - 1].items.push(w);
  }
  const day = (w: LoggedWorkout) => new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric' }).format(new Date(w.started_at));
  const detail = (w: LoggedWorkout) => {
    const volume = workoutVolume(w);
    return [formatMinutes(workoutMinutes(w)), volume > 0 ? weight.total(volume) : null].filter(Boolean).join(', ');
  };

  return (
    <Page title={t('progress.history')} onBack={back}>
      {pending ? <Text tone="ink2">{t('home.pending', { count: pending })}</Text> : null}
      {failed ? (
        <View style={styles.state}>
          <Text tone="ink2">{t('home.loadError')}</Text>
          <Button variant="secondary" label={t('home.retry')} onPress={() => void load()} />
        </View>
      ) : null}
      {!list && !failed ? <ActivityIndicator color={theme.ink2} style={styles.loader} /> : null}
      {list && !list.length ? <Text tone="ink2">{t('progress.empty')}</Text> : null}
      {months.map((m) => (
        <Rows key={m.key} title={m.title}>
          {m.items.map((w) => (
            <SwipeToDelete key={w.id} kind="workout" name={`${w.name}, ${day(w)}`} onDelete={() => remove(w)}>
              <Row
                label={w.name}
                hint={detail(w)}
                value={day(w)}
                onPress={() => router.push({ pathname: '/workout-log/[id]', params: { id: w.id } })}
              />
            </SwipeToDelete>
          ))}
        </Rows>
      ))}
      {loaded && list && list.length >= PAGE && list.length % PAGE === 0 ? (
        <Button variant="secondary" label={t('home.loadMore')} loading={busy} onPress={more} />
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  state: { gap: Spacing.three },
  loader: { marginVertical: Spacing.five },
});
