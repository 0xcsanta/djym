import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RegionSheet } from '@/components/coach/coach-prompt';
import { ProfileButton } from '@/components/profile/profile-button';
import { FolderNameSheet, FolderSheet } from '@/components/routine/folder-sheet';
import { NextRoutine } from '@/components/routine/next-routine';
import { RoutineFigure } from '@/components/routine/routine-figure';
import { RoutineSheet } from '@/components/routine/routine-sheet';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { WorkoutFlash } from '@/components/today/workout-flash';
import { Button } from '@/components/ui/button';
import { GymArt } from '@/components/ui/gym-art';
import { PressScale } from '@/components/ui/motion';
import { IconButton, Page } from '@/components/ui/page';
import { SafariNotice } from '@/components/ui/safari-notice';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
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
import { usePrefs } from '@/lib/prefs';
import { MAX_FOLDERS, MAX_ROUTINES, useRoutines, useUserFolders, useUserRoutines, type Folder, type Routine } from '@/lib/routines';
import { useUserWeakPoint, weakStatus } from '@/lib/weak-point';
import { useWorkout } from '@/lib/workout-store';
import { zonesOfExercises } from '@/lib/zones';

/** routines visibles au départ dans une liste, puis ajoutées à chaque « Afficher plus » */
const SHOWN = 3;
const MORE = 5;

/** Séances, premier écran de l'app : la prochaine en grand, les autres à lancer d'un geste, puis de quoi préparer. */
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
  const [shown, setShown] = useState<Record<string, number>>({});
  const [guided, setGuided] = useState<GuidedKind | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const library = useExerciseLibrary((s) => s.exercises);
  const hideInstall = usePrefs((s) => s.hideInstall);
  const full = routines.length >= MAX_ROUTINES;

  const reload = useCallback(() => {
    if (userId) void useRoutines.getState().load(userId);
  }, [userId]);
  useFocusEffect(reload);

  const done = useMemo(() => lastDone(routines, period ?? [], pending, userId), [routines, period, pending, userId]);
  const next = useMemo(() => nextRoutine(routines, done), [routines, done]);
  const featured = active ? null : next;
  // celles qui attendent depuis le plus longtemps d'abord, puis les jamais faites
  const sorted = useMemo(() => {
    const rank = (r: Routine) => done.get(r.id) ?? Number.MAX_SAFE_INTEGER;
    return [...routines].sort((a, b) => rank(a) - rank(b));
  }, [routines, done]);
  // déjà en grand au-dessus : pas répétée ici, sauf dans son dossier, où on s'attend à la trouver
  const loose = sorted.filter((r) => r.id !== featured?.id && !folders.some((f) => f.id === r.folderId));

  const pick = (go: () => void) => () => {
    setAdding(false);
    go();
  };

  const card = (r: Routine) => {
    const at = done.get(r.id);
    const count = t('routines.exercises', { count: r.exercises.length });
    return (
      <SwipeToDelete
        key={r.id}
        kind="routine"
        name={r.name}
        radius={Radius.lg}
        onDelete={() => (userId ? useRoutines.getState().remove(userId, r.id) : false)}>
        <View style={[styles.routine, { backgroundColor: theme.surface }]}>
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
            style={[styles.play, { backgroundColor: theme.surface2 }]}>
            <Ionicons name="play" size={19} color={theme.ink} style={styles.playIcon} />
          </PressScale>
        </View>
      </SwipeToDelete>
    );
  };

  const cards = (key: string, list: Routine[]) => {
    const count = shown[key] ?? SHOWN;
    return (
      <>
        {list.slice(0, count).map(card)}
        {list.length > count ? (
          <Button variant="secondary" label={t('train.more')} onPress={() => setShown((s) => ({ ...s, [key]: count + MORE }))} />
        ) : null}
      </>
    );
  };

  return (
    <>
      <Page
        title={t('train.title')}
        right={
          <View style={styles.actions}>
            <IconButton icon="add" size={30} label={t('train.add')} onPress={() => setAdding(true)} />
            <ProfileButton />
          </View>
        }
        refreshing={refreshing}
        onRefresh={() => {
          reload();
          void refresh();
        }}>
        <WorkoutFlash />
        {hideInstall ? null : <SafariNotice onHide={() => usePrefs.getState().dismissInstall()} />}

        {active ? (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View>
              <Text tone="ink2">{t('workout.inProgress')}</Text>
              <Text variant="hero" numberOfLines={2} accessibilityRole="header">
                {active.name}
              </Text>
            </View>
            <Button label={t('today.resume')} onPress={() => router.push('/workout')} />
          </View>
        ) : featured ? (
          <NextRoutine routine={featured} userId={userId} now={now} onOpen={() => setOpened(featured)} onStart={() => start(featured)} />
        ) : null}

        {message ? (
          <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}

        {loose.length || folders.length ? (
          <View style={styles.list}>
            <Text variant="label" tone="ink2" accessibilityRole="header">
              {t(featured && !folders.some((f) => f.id === featured.folderId) ? 'train.others' : 'train.routines')}
            </Text>
            {folders.map((f) => {
              const inside = sorted.filter((r) => r.folderId === f.id);
              // ouvert d'office s'il contient la prochaine séance
              const open = unfolded[f.id] ?? inside.some((r) => r.id === next?.id);
              return (
                <View key={f.id} style={styles.list}>
                  <SwipeToDelete kind="folder" name={f.name} onDelete={() => useRoutines.getState().removeFolder(f.id)}>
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
                  </SwipeToDelete>
                  {open ? (
                    <View style={[styles.inside, { borderLeftColor: theme.line }]}>
                      {inside.length ? (
                        cards(f.id, inside)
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
            {cards('loose', loose)}
          </View>
        ) : null}

        {routines.length ? null : status === 'error' ? (
          <View style={styles.empty}>
            <Text tone="ink2">{t('routines.loadError')}</Text>
            <Button variant="secondary" label={t('routines.retry')} onPress={reload} />
          </View>
        ) : status === 'ready' ? (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.first}>
              <Text variant="hero" accessibilityRole="header" style={styles.firstTitle}>
                {t('today.firstTitle')}
              </Text>
              <Text tone="ink2">{t('today.firstBody')}</Text>
            </View>
            <View>
              <Button label={t('today.choose')} onPress={() => router.push('/programs')} />
              {active ? null : <Button variant="ghost" label={t('workout.startEmpty')} onPress={startEmpty} />}
            </View>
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
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  card: { borderRadius: Radius.lg, padding: 20, gap: 20 },
  first: { gap: Spacing.two },
  firstTitle: { fontSize: 34, lineHeight: 39 },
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
