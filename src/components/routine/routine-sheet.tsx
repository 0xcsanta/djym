import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { FolderNameSheet } from '@/components/routine/folder-sheet';
import { Button } from '@/components/ui/button';
import { GymArt } from '@/components/ui/gym-art';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { PagePadding, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, mediaUrls, useExerciseLibrary } from '@/lib/exercises';
import { copyRoutine, MAX_FOLDERS, MAX_ROUTINES, useRoutines, useUserFolders, type Routine, type SaveError } from '@/lib/routines';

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
  const theme = useTheme();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const library = useExerciseLibrary((s) => s.exercises);
  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const marks = useMorphoMarks();
  const folders = useUserFolders(userId);
  const [step, setStep] = useState<'menu' | 'note' | 'delete' | 'folder' | 'newFolder'>('menu');
  const [busy, setBusy] = useState(false);
  const firstLine = routine.notes.trim().split('\n')[0];

  const showError = (e: SaveError) =>
    onMessage(t(e === 'limit' ? 'routines.limit' : e === 'offline' ? 'routines.offline' : 'routines.error'));

  const duplicate = async () => {
    if (!userId || busy) return;
    onMessage(null);
    if (useRoutines.getState().routines.length >= MAX_ROUTINES) showError('limit');
    else {
      setBusy(true);
      const copy = copyRoutine(routine, t('routines.copyName', { name: routine.name }).slice(0, 80));
      const res = await useRoutines.getState().save(userId, copy);
      if (!res.ok) showError(res.error);
      else if (routine.folderId) await useRoutines.getState().moveTo(copy.id, routine.folderId);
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

  const moveTo = async (folderId: string | null) => {
    if (busy) return;
    setBusy(true);
    const ok = folderId === (routine.folderId ?? null) || (await useRoutines.getState().moveTo(routine.id, folderId));
    onMessage(ok ? null : t('routines.offline'));
    onClose();
  };

  if (step === 'newFolder')
    return <FolderNameSheet onBack={() => setStep('folder')} onClose={onClose} onDone={(f) => void moveTo(f.id)} />;
  if (step === 'folder')
    return (
      <Sheet visible onClose={onClose} onBack={() => setStep('menu')} title={t('routines.folders.move')}>
        {folders.map((f) => (
          <SheetAction
            key={f.id}
            figure={<GymArt name="folder" size={34} />}
            label={f.name}
            selected={routine.folderId === f.id}
            onPress={() => moveTo(f.id)}
          />
        ))}
        {routine.folderId ? <SheetAction icon="remove-circle-outline" label={t('routines.folders.none')} onPress={() => moveTo(null)} /> : null}
        {folders.length < MAX_FOLDERS ? (
          <SheetAction icon="add" label={t('routines.folders.new')} onPress={() => setStep('newFolder')} />
        ) : null}
      </Sheet>
    );
  if (step === 'note')
    return (
      <Sheet visible onClose={onClose} onBack={() => setStep('menu')} title={t('routines.note')}>
        <View style={styles.body}>
          <Text selectable>{routine.notes}</Text>
        </View>
      </Sheet>
    );
  if (step === 'delete')
    return (
      <Sheet visible onClose={onClose} title={t('routines.deleteTitle', { name: routine.name })}>
        <View style={styles.body}>
          <Text tone="ink2">{t('routines.deleteBody')}</Text>
          <Button variant="danger" label={t('routines.delete')} loading={busy} onPress={remove} />
          <Button variant="ghost" label={t('workout.cancel')} onPress={() => setStep('menu')} />
        </View>
      </Sheet>
    );

  return (
    <Sheet visible onClose={onClose} title={routine.name}>
      <View style={styles.body}>
        <View style={styles.list}>
          {routine.exercises.map((ex) => {
            const lib = byId.get(ex.exerciseId);
            const media = lib ? mediaUrls(lib) : [];
            return (
              <View key={ex.id} style={styles.line}>
                {media.length ? (
                  // même fond que la feuille, sinon le dessin inversé garde un cadre
                  <ExerciseAnimation urls={media} label="" animate={false} style={[styles.thumb, { backgroundColor: theme.surface }]} />
                ) : (
                  <View style={[styles.thumb, styles.empty]}>
                    <Ionicons name="barbell-outline" size={22} color={theme.ink2} />
                  </View>
                )}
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
      {firstLine ? (
        <SheetAction
          label={t('routines.note')}
          hint={firstLine.length > 70 ? `${firstLine.slice(0, 70).trimEnd()}…` : firstLine}
          icon="document-text-outline"
          onPress={() => setStep('note')}
        />
      ) : null}
      <SheetAction
        label={t('routines.edit')}
        icon="create-outline"
        onPress={() => {
          onClose();
          router.push({ pathname: '/routine/[id]', params: { id: routine.id } });
        }}
      />
      <SheetAction
        label={t('routines.folders.move')}
        icon="folder-outline"
        onPress={() => setStep(folders.length ? 'folder' : 'newFolder')}
      />
      <SheetAction label={t('routines.duplicate')} icon="copy-outline" onPress={duplicate} />
      <SheetAction label={t('routines.delete')} icon="trash-outline" danger onPress={() => setStep('delete')} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  list: { gap: Spacing.two },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  thumb: { width: 46, height: 50, borderRadius: Radius.sm },
  empty: { alignItems: 'center', justifyContent: 'center' },
});
