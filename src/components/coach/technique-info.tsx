import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StyleArt } from '@/components/coach/style-art';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { pick } from '@/lib/programs';
import type { Technique } from '@/lib/techniques';

/** « Muscle, force » : à quoi sert la technique, en un coup d'œil. */
function useTechniqueGoals() {
  const { t } = useTranslation();
  return (technique: Technique) => {
    const [first, ...rest] = technique.goals.map((g) => t(`coach.techniques.goals.${g}`));
    return [first, ...rest.map((x) => x.toLowerCase())].join(', ');
  };
}

/** Explication d'une technique : ce que c'est, à quoi ça sert, comment, quand, et ce qu'il faut surveiller. */
export function TechniqueInfo({ technique }: { technique: Technique }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const goals = useTechniqueGoals();
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <StyleArt id={technique.id} size={92} />
        <View style={styles.flex}>
          <Text variant="bodyStrong" tone="accentText">
            {goals(technique)}
          </Text>
          <Text>{pick(technique.what, lang)}</Text>
        </View>
      </View>
      {(['how', 'why', 'when', 'careful'] as const).map((k) => (
        <View key={k}>
          <Text variant="bodyStrong">{t(`coach.techniques.${k}`)}</Text>
          <Text tone="ink2">{pick(technique[k], lang)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  wrap: { gap: Spacing.three },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
