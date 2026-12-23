import { useTranslation } from 'react-i18next';

import { TechniqueSheet } from '@/components/coach/technique-sheet';
import { ExerciseInfoSheet } from '@/components/exercise/exercise-info-sheet';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { BarSheet } from '@/components/workout/bar-sheet';
import { RestSheet } from '@/components/workout/rest-gap';
import { useWeight } from '@/hooks/use-weight';
import { useLibraryExercise } from '@/lib/exercises';
import { mixedRest, restAfter } from '@/lib/rest';
import { techniquesFor } from '@/lib/techniques';
import { formatNumber, formatRest } from '@/lib/workout-math';
import { useBar, useWorkout, type WorkoutExercise } from '@/lib/workout-store';

export type MenuView = 'menu' | 'rest' | 'info' | 'technique' | 'bar' | null;

type Props = {
  exercise: WorkoutExercise;
  name: string;
  view: MenuView;
  onView: (view: MenuView) => void;
  position: { first: boolean; last: boolean; inSuperset: boolean; linkedToNext: boolean };
  /** séries d'échauffement proposées avant la première série */
  warmups: { weight: number; reps: number }[];
};

/** Tout ce qu'on règle rarement sur un exercice, derrière le bouton « … ». */
export function ExerciseMenu({ exercise, name, view, onView, position, warmups }: Props) {
  const { t, i18n } = useTranslation();
  const store = useWorkout.getState();
  const lib = useLibraryExercise(exercise.exerciseId);
  const { unit } = useWeight();
  const bar = useBar(exercise.exerciseId);
  const mixed = mixedRest(exercise);
  const common = exercise.sets.length ? restAfter(exercise, exercise.sets[0]) : exercise.restSeconds;
  const close = () => onView(null);
  const run = (fn: () => void) => () => {
    close();
    fn();
  };
  return (
    <>
      <Sheet visible={view === 'menu'} onClose={close} title={name}>
        {lib ? <SheetAction label={t('exercise.details')} icon="information-circle-outline" onPress={() => onView('info')} /> : null}
        <SheetAction
          label={t(`workout.${mixed ? 'restMixed' : common ? 'restOf' : 'restOff'}`, { time: formatRest(common) })}
          icon="timer-outline"
          onPress={() => onView('rest')}
        />
        {exercise.equipment === 'barbell' ? (
          <SheetAction
            label={t('workout.bar.of', { weight: `${formatNumber(bar, i18n.language)} ${unit}` })}
            icon="barbell-outline"
            onPress={() => onView('bar')}
          />
        ) : null}
        {warmups.length ? (
          <SheetAction
            label={t('workout.warmupHint', { count: warmups.length })}
            icon="flame-outline"
            onPress={run(() => store.addWarmup(exercise.id, warmups))}
          />
        ) : null}
        {exercise.notes ? null : (
          <SheetAction
            label={t(exercise.showNotes ? 'workout.noteHide' : 'workout.noteAdd')}
            icon="create-outline"
            onPress={run(() => store.toggleNotes(exercise.id))}
          />
        )}
        {lib && techniquesFor(exercise.tracking).length ? (
          <SheetAction label={t('coach.techniques.add')} icon="flash-outline" onPress={() => onView('technique')} />
        ) : null}
        {!position.last && !position.linkedToNext ? (
          <SheetAction label={t('superset.linkNext')} icon="link-outline" onPress={run(() => store.linkNext(exercise.id))} />
        ) : null}
        {position.inSuperset ? (
          <SheetAction label={t('superset.unlink')} icon="unlink-outline" onPress={run(() => store.unlink(exercise.id))} />
        ) : null}
        {!position.first ? (
          <SheetAction label={t('routines.editor.moveUp')} icon="arrow-up" onPress={run(() => store.moveExercise(exercise.id, -1))} />
        ) : null}
        {!position.last ? (
          <SheetAction label={t('routines.editor.moveDown')} icon="arrow-down" onPress={run(() => store.moveExercise(exercise.id, 1))} />
        ) : null}
        <SheetAction
          label={t('workout.removeExercise')}
          icon="trash-outline"
          danger
          onPress={run(() => store.removeExercise(exercise.id))}
        />
      </Sheet>

      <RestSheet
        visible={view === 'rest'}
        onClose={close}
        after={null}
        current={common}
        common={mixed ? null : common}
        onPick={(sec) => {
          close();
          store.setRest(exercise.id, sec);
        }}
      />

      <BarSheet exerciseId={exercise.exerciseId} visible={view === 'bar'} onClose={close} />

      <ExerciseInfoSheet exercise={lib} visible={view === 'info'} onClose={close} />

      {lib ? (
        <TechniqueSheet
          visible={view === 'technique'}
          onClose={close}
          exercise={lib}
          notes={exercise.notes}
          usedIds={view === 'technique' ? (store.active?.exercises.map((e) => e.exerciseId) ?? []) : []}
          onApply={(id) => store.addTechnique(exercise.id, id, i18n.language.startsWith('fr') ? 'fr' : 'en')}
          onPartner={(p, note) => store.addPartner(exercise.id, p.exercise, p.place, note)}
        />
      ) : null}
    </>
  );
}
