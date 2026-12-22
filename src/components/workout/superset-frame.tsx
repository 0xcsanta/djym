import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts } from '@/constants/theme';
import type { SupersetInfo } from '@/lib/superset';

/**
 * Habillage d'un exercice qui fait partie d'un superset ou d'un circuit :
 * barre de couleur à gauche, et le nom du groupe au-dessus du premier exercice.
 */
export function SupersetFrame({ info, children }: { info: SupersetInfo | null; children: ReactNode }) {
  const { t } = useTranslation();
  if (!info) return <>{children}</>;
  return (
    <View style={[styles.frame, { borderLeftColor: info.color }]}>
      {info.first ? (
        <Text variant="label" accessibilityRole="header" style={[styles.label, { color: info.color }]}>
          {t(info.size >= 3 ? 'superset.circuit' : 'superset.superset', { letter: info.letter, count: info.size })}
          <Text variant="label" tone="ink2">
            , {t('superset.noRest')}
          </Text>
        </Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderLeftWidth: 3, paddingLeft: 13 },
  label: { fontFamily: Fonts.semibold, paddingTop: 10, paddingBottom: 4 },
});
