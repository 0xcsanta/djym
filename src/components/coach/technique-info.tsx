import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pick } from '@/lib/programs';
import type { Technique } from '@/lib/techniques';

/** Explication d'une technique : ce que c'est, comment, quand, et ce qu'il faut surveiller. */
export function TechniqueInfo({ technique }: { technique: Technique }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const lang = i18n.language;
  const parts = [
    { icon: 'trophy-outline', title: t('coach.techniques.why'), text: technique.why, color: theme.accentText },
    { icon: 'walk-outline', title: t('coach.techniques.how'), text: technique.how, color: theme.accentText },
    { icon: 'time-outline', title: t('coach.techniques.when'), text: technique.when, color: theme.accentText },
    { icon: 'alert-circle-outline', title: t('coach.techniques.careful'), text: technique.careful, color: theme.warmup },
  ] as const;
  return (
    <View style={styles.wrap}>
      <TechniqueGoals technique={technique} />
      <Text>{pick(technique.what, lang)}</Text>
      {parts.map((p) => (
        <View key={p.icon} style={styles.part}>
          <Ionicons name={p.icon} size={20} color={p.color} style={styles.icon} />
          <View style={styles.flex}>
            <Text variant="label" tone="ink2">
              {p.title}
            </Text>
            <Text>{pick(p.text, lang)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Pastilles « Muscle », « Force »… : à quoi sert la technique, en un coup d'œil. */
export function TechniqueGoals({ technique }: { technique: Technique }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.goals}>
      {technique.goals.map((g) => (
        <View key={g} style={[styles.goal, { backgroundColor: theme.tabActive }]}>
          <Text variant="caption" tone="accentText" style={{ fontFamily: Fonts.bold }}>
            {t(`coach.techniques.goals.${g}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { gap: 14 },
  part: { flexDirection: 'row', gap: 12 },
  icon: { marginTop: 1 },
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  goal: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
});
