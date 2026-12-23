import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RegionSheet } from '@/components/coach/coach-prompt';
import { FolderNameSheet, FolderSheet } from '@/components/routine/folder-sheet';
import { RoutineFigure } from '@/components/routine/routine-figure';
import { RoutineSheet } from '@/components/routine/routine-sheet';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { WorkoutFlash } from '@/components/today/workout-flash';
import { Button } from '@/components/ui/button';
import { GymArt } from '@/components/ui/gym-art';
import { PressScale } from '@/components/ui/motion';
import { IconButton, Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Tile, Tiles } from '@/components/ui/tiles';
import { Radius, Spacing } from '@/constants/theme';
import { useAgo } from '@/hooks/use-ago';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useWorkoutFeed } from '@/hooks/use-workout-feed';
import { useAuth } from '@/lib/auth-context';
import { cycleStatus, useUserCycle } from '@/lib/cycle';
import { useExerciseLibrary } from '@/lib/exercises';
import type { GuidedKind } from '@/lib/guided';
import { lastDone, nextRoutine } from '@/lib/next-routine';
import { MAX_FOLDERS, MAX_ROUTINES, useRoutines, useUserFolders, useUserRoutines, type Folder, type Routine } from '@/lib/routines';
import { useUserWeakPoint, weakStatus } from '@/lib/weak-point';
import { useWorkout } from '@/lib/workout-store';
import { zonesOfExercises } from '@/lib/zones';

/** Séances : lancer une routine d'un geste. Tout ce qui sert à préparer est rangé dessous. */
export default function TrainScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const now = useNow(60000);
  const ago = useAgo(now);
  const active = useWorkout((s) => (s.active && s.active.userId === userId ? s.active : null));
  const pending = useWorkout((s) => s.pending);
  const { period, refreshing, refresh } = useWorkoutFeed(userId);
  const routines = useUserRoutines(userId);
  const folders = useUserFolders(userId);
  const status = useRoutines((s) => s.status);
  const cycle = cycleStatus(useUserCycle(userId), now);
  const weak = weakStatus(useUserWeakPoint(userId), now);
  const { start, startEmpty, sheet } = useStartRoutine();
  const [opened, setOpened] = useState<Routine | null>(null);
  const [adding, setAdding] = useState(false);
  const [folder, setFolder] = useState<Folder | null>(null);
  const [naming, setNaming] = useState(false);
  const [unfolded, setUnfolded] = useState<Record<string, boolean>>({});
  const [guided, setGuided] = useState<GuidedKind | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const library = useExerciseLibrary((s) => s.exercises);
  const full = routines.length >= MAX_ROUTINES;

  const reload = useCallback(() => {
    if (userId) void useRoutines.getState().load(userId);
  }, [userId]);
  useFocusEffect(reload);

  const done = useMemo(() => lastDone(routines, period ?? [], pending, userId), [routines, period, pending, userId]);
  const next = useMemo(() => nextRoutine(routines, done), [routines, done]);
  // la prochaine d'abord, puis celles qui attendent depuis le plus longtemps, puis les jamais faites
  const sorted = useMemo(() => {
    const rank = (r: Routine) => (r.id === next?.id ? 0 : (done.get(r.id) ?? Number.MAX_SAFE_INTEGER));
    return [...routines].sort((a, b) => rank(a) - rank(b));
  }, [routines, done, next]);

  const pick = (go: () => void) => () => {
    setAdding(false);
    go();
  };

  const card = (r: Routine) => {
    const first = !active && r.id === next?.id;
    const at = done.get(r.id);
    const count = t('routines.exercises', { count: r.exercises.length });
    return (
      <View key={r.id} style={[styles.routine, { backgroundColor: theme.surface }]}>
        <PressScale onPress={() => setOpened(r)} accessibilityRole="button" style={styles.info}>
          <View style={styles.figure}>
            <RoutineFigure
              zones={zonesOfExercises(
                r.exercises.map((e) => e.exerciseId),
                library,
              )}
              height={82}
            />
          </View>
          <View style={styles.flex}>
            <Text variant="heading" numberOfLines={2}>
              {r.name}
            </Text>
            <Text variant="label" tone="ink2">
              {at ? t('train.doneAgo', { count, ago: ago(at).toLowerCase() }) : count}
            </Text>
          </View>
        </PressScale>
        <PressScale
          to={0.88}
          onPress={() => start(r)}
          accessibilityRole="button"
          accessibilityLabel={t('train.start', { name: r.name })}
          style={[styles.play, { backgroundColor: first ? theme.primary : theme.surface2 }]}>
          <Ionicons name="play" size={19} color={first ? theme.onPrimary : theme.ink} style={styles.playIcon} />
        </PressScale>
      </View>
    );
  };

  return (
    <>
      <Page
        title={t('train.title')}
        right={<IconButton icon="add" size={30} label={t('train.add')} onPress={() => setAdding(true)} />}
        refreshing={refreshing}
        onRefresh={() => {
          reload();
          void refresh();
        }}>
        <WorkoutFlash />

        {active ? (
          <View style={styles.active}>
            <Text tone="ink2">{t('workout.inProgress')}</Text>
            <Text variant="title" numberOfLines={2}>
              {active.name}
            </Text>
            <Button label={t('today.resume')} onPress={() => router.push('/workout')} />
          </View>
        ) : null}

        {message ? (
          <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}

        {sorted.length ? (
          <View style={styles.list}>
            {folders.map((f) => {
              const inside = sorted.filter((r) => r.folderId === f.id);
              // ouvert d'office s'il contient la prochaine séance
              const open = unfolded[f.id] ?? inside.some((r) => r.id === next?.id);
              return (
                <View key={f.id} style={styles.list}>
                  <View style={styles.folder}>
                    <PressScale
                      onPress={() => setUnfolded((o) => ({ ...o, [f.id]: !open }))}
                      accessibilityRole="button"
                      aria-expanded={open}
                      style={styles.folderMain}>
                      <GymArt name="folder" size={40} />
                      <View style={styles.flex}>
                        <Text variant="heading" numberOfLines={1}>
                          {f.name}
                        </Text>
                        <Text variant="label" tone="ink2">
                          {t('routines.folders.count', { count: inside.length })}
                        </Text>
                      </View>
                      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={theme.ink2} />
                    </PressScale>
                    <IconButton
                      icon="ellipsis-horizontal"
                      size={20}
                      tone="ink2"
                      label={t('routines.folders.options', { name: f.name })}
                      onPress={() => setFolder(f)}
                    />
                  </View>
                  {open ? (
                    <View style={[styles.inside, { borderLeftColor: theme.line }]}>
                      {inside.length ? (
                        inside.map(card)
                      ) : (
                        <Text variant="label" tone="ink2">
                          {t('routines.folders.empty')}
                        </Text>
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })}
            {sorted.filter((r) => !folders.some((f) => f.id === r.folderId)).map(card)}
          </View>
        ) : status === 'error' ? (
          <View style={styles.empty}>
            <Text tone="ink2">{t('routines.loadError')}</Text>
            <Button variant="secondary" label={t('routines.retry')} onPress={reload} />
          </View>
        ) : status === 'ready' ? (
          <View style={styles.empty}>
            <Text tone="ink2">{t('train.empty')}</Text>
            <Button label={t('today.choose')} onPress={() => router.push('/programs')} />
            <Button variant="ghost" label={t('train.createRoutine')} onPress={() => router.push('/routine/new')} />
          </View>
        ) : (
          <ActivityIndicator color={theme.ink2} style={styles.loader} />
        )}

        {cycle || weak ? (
          <Tiles title={t('train.now')}>
            {cycle ? (
              <Tile
                label={t('cycle.short')}
                hint={cycle.done ? t('cycle.doneShort') : cycle.deload ? t('cycle.deloadShort') : t('cycle.weekOf', { week: cycle.week, weeks: cycle.weeks })}
                figure={<GymArt name="cycle" size={48} />}
                onPress={() => router.push('/plan')}
              />
            ) : null}
            {weak ? (
              <Tile
                label={t('coach.weak.title')}
                hint={weak.done ? t('cycle.doneShort') : t(`coach.zones.${weak.zone}`)}
                figure={<GymArt name="target" size={48} />}
                onPress={() => router.push('/plan')}
              />
            ) : null}
          </Tiles>
        ) : null}

        <Tiles title={t('train.tools')}>
          <Tile label={t('programs.title')} figure={<GymArt name="programs" size={48} />} onPress={() => router.push('/programs')} />
          <Tile label={t('exercises.title')} figure={<GymArt name="exercises" size={48} />} onPress={() => router.push('/exercises')} />
          <Tile label={t('coach.tools.custom')} figure={<GymArt name="custom" size={48} />} onPress={() => router.push('/custom-session')} />
          <Tile label={t('coach.tools.warmup')} figure={<GymArt name="warmup" size={48} />} onPress={() => setGuided('warmup')} />
          <Tile label={t('coach.tools.stretch')} figure={<GymArt name="stretch" size={48} />} onPress={() => setGuided('stretch')} />
          <Tile label={t('coach.tools.techniques')} figure={<GymArt name="techniques" size={48} />} onPress={() => router.push('/techniques')} />
        </Tiles>
      </Page>

      <Sheet visible={adding} onClose={() => setAdding(false)} title={t('train.add')}>
        <SheetAction figure={<GymArt name="empty" size={38} />} label={t('train.addEmpty')} hint={t('train.addEmptyHint')} onPress={pick(startEmpty)} />
        <SheetAction figure={<GymArt name="custom" size={38} />} label={t('coach.tools.custom')} hint={t('train.addCustomHint')} onPress={pick(() => router.push('/custom-session'))} />
        <SheetAction
          figure={<GymArt name="routine" size={38} />}
          label={t('routines.new')}
          hint={full ? t('routines.limit') : t('train.addRoutineHint')}
          disabled={full}
          onPress={pick(() => router.push('/routine/new'))}
        />
        {routines.length && folders.length < MAX_FOLDERS ? (
          <SheetAction
            figure={<GymArt name="folder" size={38} />}
            label={t('routines.folders.new')}
            hint={t('routines.folders.hint')}
            onPress={pick(() => setNaming(true))}
          />
        ) : null}
      </Sheet>

      {naming ? <FolderNameSheet onClose={() => setNaming(false)} onDone={() => setNaming(false)} /> : null}
      {folder ? <FolderSheet folder={folder} onClose={() => setFolder(null)} onMessage={setMessage} /> : null}
      <RegionSheet kind={guided} onClose={() => setGuided(null)} />

      {opened ? <RoutineSheet routine={opened} onClose={() => setOpened(null)} onStart={start} onMessage={setMessage} /> : null}
      {sheet}
    </>
  );
}

const styles = StyleSheet.create({
  active: { gap: Spacing.two },
  flex: { flex: 1 },
  list: { gap: 10 },
  routine: { flexDirection: 'row', alignItems: 'center', borderRadius: Radius.lg, paddingRight: 14 },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingLeft: 14, paddingRight: 10 },
  figure: { flexDirection: 'row', gap: 2 },
  folder: { flexDirection: 'row', alignItems: 'center', marginRight: -8 },
  folderMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingLeft: 14, paddingRight: 4 },
  inside: { gap: 10, marginLeft: 6, paddingLeft: 10, borderLeftWidth: 2 },
  play: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  playIcon: { marginLeft: 3 },
  empty: { gap: Spacing.three, paddingVertical: Spacing.two },
  loader: { marginVertical: Spacing.five },
});
