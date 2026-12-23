import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { Row, Rows } from '@/components/ui/list';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Equipment } from '@/lib/account';
import { exerciseName, type LibraryExercise } from '@/lib/exercises';
import { pickExercises, type Level, type MatchedRule, type MorphoMarks, type MovementAdvice, type Trait } from '@/lib/morpho-rules';

/** Explication d'une règle : pourquoi, puis comment régler l'exercice. */
export function RuleText({ rule }: { rule: MatchedRule }) {
  const { t } = useTranslation();
  return (
    <View style={styles.rule}>
      <Text>{t(`morpho.rules.${rule.id}.do`)}</Text>
      <Text variant="label" tone="ink2">
        {t(`morpho.rules.${rule.id}.why`)} ({t(`morpho.evidence.${rule.evidence}`).toLowerCase()})
      </Text>
    </View>
  );
}

/** Ce qui, dans le profil, déclenche ces règles : « Clavicules : courtes, Bras : longs ». */
export function useTraitsText(rules: MatchedRule[]): string {
  const { t, i18n } = useTranslation();
  const all = rules
    .flatMap((r) => Object.entries(r.when) as [Trait, Level][])
    .map(([trait, level]) =>
      t('morpho.profile.gauge', {
        name: t(`morpho.traits.${trait}.name`),
        value: t(`morpho.traits.${trait}.levels.${level}`).toLocaleLowerCase(i18n.language),
      }),
    );
  return [...new Set(all)].join(', ');
}

function ExerciseLinks({ title, exercises, marks }: { title: string; exercises: LibraryExercise[]; marks: MorphoMarks }) {
  const { i18n } = useTranslation();
  const router = useRouter();
  if (!exercises.length) return null;
  return (
    <Rows title={title}>
      {exercises.map((ex) => (
        <Row
          key={ex.id}
          role="link"
          label={exerciseName(ex, i18n.language)}
          leading={<MorphoMark slug={ex.slug} marks={marks} size={14} />}
          onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })}
        />
      ))}
    </Rows>
  );
}

/** Un mouvement et ce que la morphologie y change : une ligne, qui s'ouvre sur les réglages et les exercices. */
export function AdviceCard({
  advice,
  library,
  equipment,
}: {
  advice: MovementAdvice;
  library: LibraryExercise[];
  equipment: Equipment | null | undefined;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const marks = useMorphoMarks();
  const exercises = pickExercises(advice.picks, library, equipment);
  const caution = advice.caution.map((slug) => library.find((e) => e.slug === slug)).filter((e): e is LibraryExercise => !!e);
  const because = useTraitsText(advice.rules);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: theme.line }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        aria-expanded={open}
        style={({ pressed }) => [styles.head, pressed && { opacity: 0.6 }]}>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{t(`morpho.movements.${advice.movement}`)}</Text>
          <Text variant="caption" tone="ink2">
            {because}
          </Text>
        </View>
        <Text variant="label" tone={advice.verdict === 'good' ? 'okText' : advice.verdict === 'neutral' ? 'ink2' : 'accentText'}>
          {t(`morpho.verdicts.${advice.verdict}`)}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={theme.ink2} />
      </Pressable>
      {open ? (
        <View style={styles.open}>
          {advice.rules.map((rule) => (
            <RuleText key={rule.id} rule={rule} />
          ))}
          <ExerciseLinks title={t('morpho.advice.toTry')} exercises={exercises} marks={marks} />
          <ExerciseLinks title={t('morpho.recommended.cautionList')} exercises={caution} marks={marks} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 58, paddingVertical: 8 },
  open: { gap: Spacing.three, paddingBottom: Spacing.four },
  rule: { gap: 2 },
});
