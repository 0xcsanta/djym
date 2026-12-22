import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Equipment } from '@/lib/account';
import { exerciseName, type LibraryExercise } from '@/lib/exercises';
import { pickExercises, type Evidence, type Level, type MatchedRule, type MorphoMarks, type MovementAdvice, type Trait, type Verdict } from '@/lib/morpho-rules';

function VerdictPill({ verdict }: { verdict: Verdict }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const look = {
    good: { bg: theme.doneRow, fg: theme.okText },
    adapt: { bg: theme.tabActive, fg: theme.accentText },
    mixed: { bg: theme.tabActive, fg: theme.accentText },
    neutral: { bg: theme.surface2, fg: theme.ink2 },
  }[verdict];
  return (
    <View style={[styles.pill, { backgroundColor: look.bg }]}>
      <Text variant="caption" style={{ color: look.fg, fontFamily: Fonts.semibold }}>
        {t(`morpho.verdicts.${verdict}`)}
      </Text>
    </View>
  );
}

function EvidenceTag({ evidence }: { evidence: Evidence }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={[styles.tag, { borderColor: theme.line }]}>
      <Text variant="caption" tone="ink2">
        {t(`morpho.evidence.${evidence}`)}
      </Text>
    </View>
  );
}

/** Explication d'une règle : pourquoi, puis comment régler l'exercice. */
export function RuleText({ rule }: { rule: MatchedRule }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.rule}>
      <Text tone="ink2">{t(`morpho.rules.${rule.id}.why`)}</Text>
      <View style={styles.how}>
        <Ionicons name="options-outline" size={18} color={theme.accentText} style={styles.howIcon} />
        <Text style={styles.flex}>{t(`morpho.rules.${rule.id}.do`)}</Text>
      </View>
      <EvidenceTag evidence={rule.evidence} />
    </View>
  );
}

function ExerciseLinks({ title, exercises, marks }: { title: string; exercises: LibraryExercise[]; marks: MorphoMarks }) {
  const { i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  if (!exercises.length) return null;
  return (
    <View style={styles.picks}>
      <Text variant="label" tone="ink2">
        {title}
      </Text>
      {exercises.map((ex) => (
        <Pressable
          key={ex.id}
          onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })}
          accessibilityRole="link"
          style={({ pressed }) => [styles.pick, { backgroundColor: theme.surface2, opacity: pressed ? 0.6 : 1 }]}>
          <Text variant="label" style={[styles.flex, { fontFamily: Fonts.semibold }]}>
            <MorphoMark slug={ex.slug} marks={marks} size={12} />
            {exerciseName(ex, i18n.language)}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={theme.ink2} />
        </Pressable>
      ))}
    </View>
  );
}

/** Conseils pour un mouvement : verdict, exercices à essayer, explications dépliables. */
export function AdviceCard({
  advice,
  library,
  equipment,
  initiallyOpen,
}: {
  advice: MovementAdvice;
  library: LibraryExercise[];
  equipment: Equipment | null | undefined;
  initiallyOpen?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState(!!initiallyOpen);
  const marks = useMorphoMarks();
  const exercises = pickExercises(advice.picks, library, equipment);
  const caution = advice.caution.map((slug) => library.find((e) => e.slug === slug)).filter((e): e is LibraryExercise => !!e);
  // ce qui, dans le profil, déclenche ces conseils : « Clavicules : courtes »
  const because = [...new Set(advice.rules.flatMap((r) => Object.entries(r.when) as [Trait, Level][]).map(([trait, level]) =>
    t('morpho.profile.gauge', {
      name: t(`morpho.traits.${trait}.name`),
      value: t(`morpho.traits.${trait}.levels.${level}`).toLocaleLowerCase(i18n.language),
    }),
  ))];
  return (
    <GlassCard style={styles.card}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.head}>
        <Text variant="heading" style={styles.flex}>
          {t(`morpho.movements.${advice.movement}`)}
        </Text>
        <VerdictPill verdict={advice.verdict} />
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={theme.ink2} />
      </Pressable>

      <Text variant="caption" tone="accentText">
        {because.join(' · ')}
      </Text>

      {open ? advice.rules.map((rule) => <RuleText key={rule.id} rule={rule} />) : null}

      <ExerciseLinks title={t('morpho.advice.toTry')} exercises={exercises} marks={marks} />
      <ExerciseLinks title={t('morpho.recommended.cautionList')} exercises={caution} marks={marks} />

      {open ? null : (
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={styles.more}>
          <Text variant="label" tone="accentText">
            {t('morpho.advice.more')}
          </Text>
        </Pressable>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: TouchTarget - 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  tag: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 1 },
  rule: { gap: Spacing.two, paddingBottom: Spacing.two },
  how: { flexDirection: 'row', gap: Spacing.two },
  howIcon: { marginTop: 2 },
  picks: { gap: 6 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: TouchTarget, paddingHorizontal: 12, borderRadius: Radius.md },
  more: { minHeight: TouchTarget - 8, justifyContent: 'center' },
});
