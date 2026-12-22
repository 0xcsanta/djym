import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { GOAL_ICONS, Pill } from '@/components/routine/program-list';
import { Button } from '@/components/ui/button';
import { GlassCard, ScreenGlow } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { pick, programById, programToRoutines, repRange } from '@/lib/programs';
import { MAX_ROUTINES, useRoutines, useUserRoutines } from '@/lib/routines';
import { supersetInfo } from '@/lib/superset';
import { formatRest } from '@/lib/workout-math';

/** Détail d'un programme du catalogue : ses séances, puis « Ajouter les routines ». */
export default function ProgramScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const lang = i18n.language;
  const { id } = useLocalSearchParams<{ id: string }>();
  const program = programById(id);
  const userId = useAuth().session?.user.id;
  const routines = useUserRoutines(userId);
  const library = useExerciseLibrary((s) => s.exercises);
  const marks = useMorphoMarks();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void useExerciseLibrary.getState().load();
  }, []);

  const back = () =>
    router.canGoBack() ? router.back() : router.replace({ pathname: '/train', params: { section: 'routines' } });

  const bySlug = new Map(library.filter((e) => e.slug).map((e) => [e.slug as string, e]));
  const count = program?.routines.length ?? 0;
  const free = MAX_ROUTINES - routines.length;
  const names = program ? program.routines.map((r) => `${program.short} · ${pick(r.name, lang)}`) : [];
  const already = names.length > 0 && names.every((n) => routines.some((r) => r.name === n));

  const add = async () => {
    if (!program || !userId) return;
    if (free < count) return setError(t('programs.noRoom', { count }));
    setSaving(true);
    setError(null);
    const list = programToRoutines(program, library, lang, (range) => t('programs.rangeNote', { range }));
    for (const r of list) {
      const res = await useRoutines.getState().save(userId, r);
      if (!res.ok) {
        setSaving(false);
        setError(t(res.error === 'limit' ? 'routines.limit' : res.error === 'offline' ? 'routines.offline' : 'routines.error'));
        return;
      }
    }
    setSaving(false);
    router.dismissTo({ pathname: '/train', params: { section: 'routines' } });
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <Pressable onPress={back} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('programs.back')} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color={theme.accentText} />
        </Pressable>
      </View>

      {!program ? (
        <View style={styles.content}>
          <Text tone="ink2">{t('programs.notFound')}</Text>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 140 + insets.bottom }]}>
            <View style={styles.hero}>
              <View style={[styles.icon, { backgroundColor: theme.tabActive }]}>
                <Ionicons name={GOAL_ICONS[program.goal]} size={26} color={theme.accentText} />
              </View>
              <Text variant="display" accessibilityRole="header">
                {pick(program.name, lang)}
              </Text>
              <Text tone="ink2" style={styles.lead}>
                {pick(program.summary, lang)}
              </Text>
              <View style={styles.pills}>
                <Pill label={t(`programs.goal.${program.goal}`)} />
                <Pill label={t(`programs.level.${program.level}`)} />
                <Pill label={t('programs.days', { count: program.days })} />
                <Pill label={t('programs.minutes', { count: program.minutes })} />
              </View>
            </View>

            <GlassCard style={styles.howTo}>
              <Text variant="heading" style={styles.bold}>
                {t('programs.howTo')}
              </Text>
              <Text tone="ink2" style={styles.lead}>
                {pick(program.howTo, lang)}
              </Text>
              <Text variant="caption" tone="ink2">
                {t('programs.weightsHint')}
              </Text>
            </GlassCard>

            {library.length === 0 ? <ActivityIndicator color={theme.ink2} /> : null}

            {program.routines.map((r, i) => {
              const groups = supersetInfo(r.items, theme.primary);
              return (
              <GlassCard key={i} style={styles.routine}>
                <View style={styles.routineHead}>
                  <View style={[styles.num, { backgroundColor: theme.primary }]}>
                    <Text variant="label" style={{ color: theme.onPrimary, fontFamily: Fonts.bold }}>
                      {i + 1}
                    </Text>
                  </View>
                  <Text variant="heading" style={[styles.bold, styles.flex]}>
                    {pick(r.name, lang)}
                  </Text>
                </View>
                {r.items.map((item, j) => {
                  const ex = bySlug.get(item.slug);
                  const range = repRange(item);
                  return (
                    <View key={j} style={[styles.row, { borderTopColor: theme.glassLine }]}>
                      {groups[j] ? <View style={[styles.link, { backgroundColor: groups[j]?.color }]} /> : null}
                      <Text style={styles.flex} numberOfLines={2}>
                        <MorphoMark slug={ex?.slug} marks={marks} />
                        {ex ? exerciseName(ex, lang) : '…'}
                      </Text>
                      <View style={styles.right}>
                        <Text variant="label" style={{ fontFamily: Fonts.bold, color: theme.accentText }}>
                          {range
                            ? t('programs.sets', { sets: item.sets, reps: range })
                            : t('programs.holdSets', { sets: item.sets, seconds: item.seconds ?? 0 })}
                        </Text>
                        <Text variant="caption" tone="ink2">
                          {groups[j] && !groups[j]?.last ? t('superset.noRest') : t('programs.rest', { time: formatRest(item.rest) })}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </GlassCard>
              );
            })}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.three), backgroundColor: theme.bg, borderTopColor: theme.glassLine }]}>
            <View style={styles.footerInner}>
              {error ? (
                <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
                  {error}
                </Text>
              ) : already ? (
                <Text variant="caption" tone="ink2">
                  {t('programs.already')}
                </Text>
              ) : null}
              <Button
                label={t('programs.add', { count })}
                icon={<Ionicons name="add" size={22} color={theme.onPrimary} />}
                onPress={add}
                loading={saving}
                disabled={library.length === 0 || !userId}
              />
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontFamily: Fonts.bold },
  header: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.two },
  backBtn: { width: TouchTarget, height: TouchTarget, justifyContent: 'center' },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  hero: { gap: Spacing.two, paddingBottom: Spacing.two },
  icon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  lead: { lineHeight: 23 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: Spacing.one },
  howTo: { gap: Spacing.two },
  routine: { gap: 0, paddingBottom: Spacing.two },
  routineHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingBottom: Spacing.two },
  num: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  link: { width: 3, alignSelf: 'stretch', borderRadius: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 10, borderTopWidth: 1 },
  right: { alignItems: 'flex-end' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, paddingTop: Spacing.three },
  footerInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three, gap: Spacing.two },
});
