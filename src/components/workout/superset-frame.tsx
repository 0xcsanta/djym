import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Spacing } from '@/constants/theme';
import type { SupersetInfo } from '@/lib/superset';

/**
 * Habillage d'un exercice qui fait partie d'un superset ou d'un circuit :
 * barre de couleur à gauche, et le nom du groupe au-dessus du premier exercice.
 */
export function SupersetFrame({ info, children }: { info: SupersetInfo | null; children: ReactNode }) {
  const { t } = useTranslation();
  if (!info) return <>{children}</>;
  const kind = info.size >= 3 ? 'circuit' : 'superset';
  return (
    <View style={[styles.frame, { borderLeftColor: info.color }]}>
      {info.first ? (
        <View style={styles.label} accessibilityRole="header">
          <Ionicons name={kind === 'circuit' ? 'repeat' : 'link'} size={14} color={info.color} />
          <Text variant="caption" style={{ color: info.color, fontFamily: Fonts.bold }}>
            {t(`superset.${kind}`, { letter: info.letter, count: info.size })}
          </Text>
          <Text variant="caption" tone="ink2">
            · {t('superset.noRest')}
          </Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderLeftWidth: 4 },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three - 4,
    paddingTop: Spacing.three,
    marginBottom: -Spacing.two,
  },
});
