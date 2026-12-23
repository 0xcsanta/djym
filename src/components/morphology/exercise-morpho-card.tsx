import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTraitsText } from '@/components/morphology/advice-card';
import { useMorphoMarks } from '@/components/morphology/recommended';
import { Text } from '@/components/ui/text';
import { Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { pickExercises, rulesForExercise, type MatchedRule } from '@/lib/morpho-rules';
import { useUserMorphology } from '@/lib/morphology';

/**
 * Le diagnostic d'un exercice pour la morphologie de la personne : conseillé ou non, à cause de quelle
 * proportion, pourquoi, et quoi faire. Rien si rien ne ressort.
 */
export function ExerciseMorphoCard({ slug }: { slug: string | null }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const userId = useAuth().session?.user.id;
  const equipment = useUserAccount(userId)?.equipment;
  const library = useExerciseLibrary((s) => s.exercises);
  const { profile } = useUserMorphology(userId);
  const marks = useMorphoMarks();
  const [open, setOpen] = useState(false);
  const rules = rulesForExercise(slug, profile);
  if (!slug || !rules.length) return null;

  const caution = marks.caution.has(slug);
  const good = !caution && marks.recommended.has(slug);
  const color = caution ? theme.warmup : good ? theme.accentText : theme.ink;
  // les règles qui le déconseillent d'abord ; celles qui jouent en sa faveur sont à part
  const main = caution ? rules.filter((r) => r.caution?.includes(slug)) : rules;
  const inFavor = rules.filter((r) => !main.includes(r));
  // déconseillé : par quoi le remplacer. Conseillé : ce qu'il remplace.
  const others = caution
    ? pickExercises([...new Set(main.flatMap((r) => r.picks))].filter((s) => !marks.caution.has(s)), library, equipment)
    : pickExercises([...new Set(main.flatMap((r) => r.caution ?? []))], library, null);
  const list = others.slice(0, 3).map((e) => exerciseName(e, i18n.language)).join(', ');
  return (
    <View style={styles.card}>
      <View style={styles.title}>
        {caution || good ? <Ionicons name={caution ? 'warning' : 'star'} size={18} color={color} /> : null}
        <Text variant="heading" style={[styles.flex, { color }]} accessibilityRole="header">
          {t(caution ? 'morpho.card.notForYou' : good ? 'morpho.recommended.label' : 'morpho.card.title')}
        </Text>
      </View>
      {list && !caution ? <Text>{t('morpho.card.insteadOf', { list })}</Text> : null}
      {(open ? main : main.slice(0, 1)).map((rule) => (
        <Reason key={rule.id} rule={rule} advice={open} />
      ))}
      {list && caution ? <Text>{t('morpho.card.instead', { list })}</Text> : null}
      {open && inFavor.length ? (
        <>
          <Text variant="bodyStrong" accessibilityRole="header">
            {t('morpho.card.inFavor')}
          </Text>
          {inFavor.map((rule) => (
            <Reason key={rule.id} rule={rule} advice={false} />
          ))}
        </>
      ) : null}
      {open ? (
        <Text variant="caption" tone="ink2">
          {caution ? `${t('morpho.card.care')} ` : ''}
          {t('morpho.card.source')}
        </Text>
      ) : null}
      <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" aria-expanded={open} style={styles.more}>
        <Text variant="label" tone="accentText">
          {t(open ? 'morpho.card.less' : 'morpho.card.more')}
        </Text>
      </Pressable>
    </View>
  );
}

/** Une raison : la proportion en cause, l'explication, puis ce qu'on peut faire. */
function Reason({ rule, advice }: { rule: MatchedRule; advice: boolean }) {
  const { t } = useTranslation();
  const because = useTraitsText([rule]);
  return (
    <View style={styles.reason}>
      <Text variant="bodyStrong">{because}</Text>
      <Text>{t(`morpho.rules.${rule.id}.why`)}</Text>
      {advice ? <Text tone="ink2">{t(`morpho.rules.${rule.id}.do`)}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.two },
  title: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  reason: { gap: 4 },
  more: { minHeight: TouchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
});
