import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { hasProgram, pick, programById, programMinutes, programToRoutines, repRange } from '@/lib/programs';
import { MAX_ROUTINES, useRoutines, useUserRoutines } from '@/lib/routines';
import { supersetInfo } from '@/lib/superset';

/** Détail d'un programme du catalogue : ses séances, puis « Ajouter les routines ». */
export default function ProgramScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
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

  const back = useBack('/programs');

  const bySlug = new Map(library.filter((e) => e.slug).map((e) => [e.slug as string, e]));
  const count = program?.routines.length ?? 0;
  const free = MAX_ROUTINES - routines.length;
  const already = !!program && hasProgram(program, routines, lang);

  const add = async () => {
    if (!program || !userId) return;
    if (free < count) return setError(t('programs.noRoom', { count }));
    setSaving(true);
    setError(null);
    const list = programToRoutines(
      program,
      library,
      lang,
      (range) => t('programs.rangeNote', { range }),
      routines.map((r) => r.name),
    );
    for (const r of list) {
      const res = await useRoutines.getState().save(userId, r);
      if (!res.ok) {
        setSaving(false);
        setError(t(res.error === 'limit' ? 'routines.limit' : res.error === 'offline' ? 'routines.offline' : 'routines.error'));
        return;
      }
    }
    setSaving(false);
    router.dismissTo('/train');
  };

  if (!program)
    return (
      <Page onBack={back}>
        <Text tone="ink2">{t('programs.notFound')}</Text>
      </Page>
    );

  return (
    <Page
      title={pick(program.name, lang)}
      onBack={back}
      footer={
        <>
          {error || already ? (
            <Text variant="label" tone={error ? 'danger' : 'ink2'} accessibilityLiveRegion="polite">
              {error ?? t('programs.already')}
            </Text>
          ) : null}
          <Button label={t('programs.add', { count })} onPress={add} loading={saving} disabled={library.length === 0 || !userId} />
        </>
      }>
      <Text tone="ink2">
        {[
          t('programs.days', { count: program.days }),
          t(`programs.level.${program.level}`).toLowerCase(),
          t('programs.minutes', { count: programMinutes(program) }),
        ].join(', ')}
      </Text>
      <Text>{pick(program.summary, lang)}</Text>

      {library.length === 0 ? <ActivityIndicator color={theme.ink2} /> : null}

      {program.routines.map((r, i) => {
        const groups = supersetInfo(r.items, theme.accentText);
        return (
          <View key={i} style={styles.routine}>
            <Text variant="heading" accessibilityRole="header" style={styles.name}>
              {pick(r.name, lang)}
            </Text>
            {r.items.map((item, j) => {
              const ex = bySlug.get(item.slug);
              const range = repRange(item);
              const group = groups[j];
              return (
                <View key={j} style={[styles.row, { borderTopColor: theme.line }]}>
                  {group ? <View style={[styles.link, { backgroundColor: group.color }]} /> : null}
                  <Text style={styles.flex}>
                    <MorphoMark slug={ex?.slug} marks={marks} />
                    {ex ? exerciseName(ex, lang) : '…'}
                    {group && !group.last ? <Text variant="caption" tone="ink2">{` ${t('superset.noRest')}`}</Text> : null}
                  </Text>
                  <Text variant="label" tone="ink2" style={styles.sets}>
                    {range
                      ? t('programs.sets', { sets: item.sets, reps: range })
                      : t('programs.holdSets', { sets: item.sets, seconds: item.seconds ?? 0 })}
                  </Text>
                </View>
              );
            })}
          </View>
        );
      })}

      <View style={styles.routine}>
        <Text variant="heading" accessibilityRole="header" style={styles.name}>
          {t('programs.howTo')}
        </Text>
        <Text tone="ink2">{pick(program.howTo, lang)}</Text>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  routine: { marginTop: Spacing.two },
  name: { paddingBottom: Spacing.two },
  link: { width: 3, alignSelf: 'stretch', borderRadius: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 46, paddingVertical: 6, borderTopWidth: 1 },
  sets: { fontFamily: Fonts.semibold },
});
