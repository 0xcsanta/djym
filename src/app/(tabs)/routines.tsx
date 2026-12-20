import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ScreenGlow } from '@/components/ui/glass';
import { useTabBarSpace } from '@/components/ui/tab-bar-space';
import { RoutineCard } from '@/components/routine/routine-card';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import { copyRoutine, MAX_ROUTINES, useRoutines, useUserRoutines, type Routine, type SaveError } from '@/lib/routines';

export default function RoutinesScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const routines = useUserRoutines(userId);
  const status = useRoutines((s) => s.status);
  const { start, sheet: startSheet } = useStartRoutine();
  const [menuFor, setMenuFor] = useState<Routine | null>(null);
  const [deleteFor, setDeleteFor] = useState<Routine | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const full = routines.length >= MAX_ROUTINES;

  useFocusEffect(
    useCallback(() => {
      if (userId) void useRoutines.getState().load(userId);
      void useExerciseLibrary.getState().load();
    }, [userId]),
  );

  const showError = (e: SaveError) =>
    setMessage(t(e === 'limit' ? 'routines.limit' : e === 'offline' ? 'routines.offline' : 'routines.error'));

  const duplicate = async (r: Routine) => {
    setMenuFor(null);
    if (!userId) return;
    if (full) return setMessage(t('routines.limit'));
    setBusy(true);
    const res = await useRoutines.getState().save(userId, copyRoutine(r, t('routines.copyName', { name: r.name }).slice(0, 80)));
    setBusy(false);
    if (!res.ok) showError(res.error);
  };

  const remove = async (r: Routine) => {
    setDeleteFor(null);
    if (!userId) return;
    setBusy(true);
    const ok = await useRoutines.getState().remove(userId, r.id);
    setBusy(false);
    if (!ok) setMessage(t('routines.offline'));
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.four, paddingBottom: tabSpace }]}>
        <View style={styles.header}>
          <Text variant="title" accessibilityRole="header" style={styles.flex}>
            {t('routines.title')}
          </Text>
          <View style={[styles.count, { backgroundColor: full ? theme.dangerSurface : theme.surface2 }]}>
            <Text variant="label" style={full ? { color: theme.danger } : undefined}>
              {t('routines.count', { count: routines.length })}
            </Text>
          </View>
        </View>
        <Text tone="ink2">{t('routines.subtitle')}</Text>

        <View style={styles.cta}>
          <Button
            label={t('routines.new')}
            icon={<Ionicons name="add" size={22} color={theme.onPrimary} />}
            disabled={full}
            onPress={() => router.push('/routine/new')}
          />
          {full ? (
            <Text variant="caption" tone="ink2">
              {t('routines.limit')}
            </Text>
          ) : null}
        </View>

        {message ? (
          <View style={[styles.banner, { backgroundColor: theme.dangerSurface }]} accessibilityLiveRegion="polite">
            <Text variant="label" style={[styles.flex, { color: theme.danger }]}>
              {message}
            </Text>
            <Button variant="ghost" label={t('common.close')} onPress={() => setMessage(null)} />
          </View>
        ) : null}

        {busy || (status === 'loading' && !routines.length) ? (
          <ActivityIndicator style={styles.loader} color={theme.ink2} />
        ) : null}

        {status === 'error' && !routines.length ? (
          <View style={styles.empty}>
            <Text tone="ink2">{t('routines.loadError')}</Text>
            <Button variant="secondary" label={t('routines.retry')} onPress={() => userId && useRoutines.getState().load(userId)} />
          </View>
        ) : null}

        {status === 'ready' && !routines.length ? (
          <View style={[styles.emptyCard, { borderColor: theme.line }]}>
            <Ionicons name="list-outline" size={28} color={theme.ink2} />
            <Text tone="ink2" style={styles.center}>
              {t('routines.empty')}
            </Text>
          </View>
        ) : null}

        <View style={styles.list}>
          {routines.map((r) => (
            <RoutineCard
              key={r.id}
              routine={r}
              onStart={() => start(r)}
              onMenu={() => setMenuFor(r)}
              onPress={() => router.push({ pathname: '/routine/[id]', params: { id: r.id } })}
            />
          ))}
        </View>

        <Sheet visible={!!menuFor} onClose={() => setMenuFor(null)} title={menuFor?.name}>
          <SheetAction
            label={t('routines.edit')}
            icon="create-outline"
            onPress={() => {
              const r = menuFor;
              setMenuFor(null);
              if (r) router.push({ pathname: '/routine/[id]', params: { id: r.id } });
            }}
          />
          <SheetAction label={t('routines.duplicate')} icon="copy-outline" onPress={() => menuFor && duplicate(menuFor)} />
          <SheetAction
            label={t('routines.delete')}
            icon="trash-outline"
            danger
            onPress={() => {
              setDeleteFor(menuFor);
              setMenuFor(null);
            }}
          />
        </Sheet>

        <Sheet
          visible={!!deleteFor}
          onClose={() => setDeleteFor(null)}
          title={deleteFor ? t('routines.deleteTitle', { name: deleteFor.name }) : undefined}>
          <Text tone="ink2" style={styles.sheetBody}>
            {t('routines.deleteBody')}
          </Text>
          <SheetAction label={t('routines.delete')} icon="trash-outline" danger onPress={() => deleteFor && remove(deleteFor)} />
          <SheetAction label={t('workout.cancel')} onPress={() => setDeleteFor(null)} />
        </Sheet>

        {startSheet}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.five,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  count: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three, borderRadius: Radius.pill },
  cta: { marginTop: Spacing.three, gap: Spacing.two },
  banner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingLeft: 12, borderRadius: Radius.md },
  loader: { marginTop: Spacing.four },
  empty: { gap: Spacing.two, marginTop: Spacing.four },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.four,
    padding: Spacing.four,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.lg,
  },
  list: { gap: Spacing.three, marginTop: Spacing.three },
  sheetBody: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
