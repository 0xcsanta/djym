import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { copyRoutine, MAX_ROUTINES, useRoutines, type Routine, type SaveError } from '@/lib/routines';

type Props = {
  routine: Routine;
  onClose: () => void;
  onStart: (routine: Routine) => void;
  /** erreur à afficher sur la page, une fois le panneau fermé */
  onMessage: (text: string | null) => void;
};

/** Détail d'une routine : ses exercices, la lancer, et ce qu'on peut en faire. */
export function RoutineSheet({ routine, onClose, onStart, onMessage }: Props) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const library = useExerciseLibrary((s) => s.exercises);
  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const marks = useMorphoMarks();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const showError = (e: SaveError) =>
    onMessage(t(e === 'limit' ? 'routines.limit' : e === 'offline' ? 'routines.offline' : 'routines.error'));

  const duplicate = async () => {
    if (!userId || busy) return;
    onMessage(null);
    if (useRoutines.getState().routines.length >= MAX_ROUTINES) showError('limit');
    else {
      setBusy(true);
      const res = await useRoutines.getState().save(userId, copyRoutine(routine, t('routines.copyName', { name: routine.name }).slice(0, 80)));
      if (!res.ok) showError(res.error);
    }
    onClose();
  };

  const remove = async () => {
    if (!userId || busy) return;
    setBusy(true);
    const ok = await useRoutines.getState().remove(userId, routine.id);
    onMessage(ok ? null : t('routines.offline'));
    onClose();
  };

  if (confirm)
    return (
      <Sheet visible onClose={onClose} title={t('routines.deleteTitle', { name: routine.name })}>
        <View style={styles.body}>
          <Text tone="ink2">{t('routines.deleteBody')}</Text>
          <Button variant="danger" label={t('routines.delete')} loading={busy} onPress={remove} />
          <Button variant="ghost" label={t('workout.cancel')} onPress={() => setConfirm(false)} />
        </View>
      </Sheet>
    );

  return (
    <Sheet visible onClose={onClose} title={routine.name}>
      <View style={styles.body}>
        <View style={styles.list}>
          {routine.exercises.map((ex) => {
            const lib = byId.get(ex.exerciseId);
            return (
              <View key={ex.id} style={styles.line}>
                <Text style={styles.flex}>
                  <MorphoMark slug={lib?.slug} marks={marks} size={13} />
                  {lib ? exerciseName(lib, i18n.language) : t('routines.unknownExercise')}
                </Text>
                <Text tone="ink2">{t('today.sets', { count: ex.sets.filter((s) => s.type !== 'warmup').length })}</Text>
              </View>
            );
          })}
        </View>
        <Button
          label={t('routines.start')}
          onPress={() => {
            onClose();
            onStart(routine);
          }}
        />
      </View>
      <SheetAction
        label={t('routines.edit')}
        icon="create-outline"
        onPress={() => {
          onClose();
          router.push({ pathname: '/routine/[id]', params: { id: routine.id } });
        }}
      />
      <SheetAction label={t('routines.duplicate')} icon="copy-outline" onPress={duplicate} />
      <SheetAction label={t('routines.delete')} icon="trash-outline" danger onPress={() => setConfirm(true)} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  list: { gap: Spacing.two },
  line: { flexDirection: 'row', gap: Spacing.three },
});
