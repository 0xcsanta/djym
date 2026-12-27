import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { GIRTHS, type Girth } from '@/lib/silhouette';

type Props = {
  /** tours estimés, en cm */
  girths: Partial<Record<Girth, number>>;
  /** largeurs de face déjà mesurées ; sinon il faut refaire la photo */
  ready: boolean;
  hasSide: boolean;
  weighed: boolean;
  onSide: () => void;
};

/** Tours estimés : poitrine, taille, cuisse, bras. */
export function GirthResult({ girths, ready, hasSide, weighed, onSide }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const inches = i18n.language.startsWith('en');
  const length = (cm: number) => t('morpho.photo.lengthValue', { value: Math.round(inches ? cm / 2.54 : cm) });
  return (
    <View style={styles.wrap}>
      <Text variant="heading" accessibilityRole="header">
        {t('morpho.girths.title')}
      </Text>
      {ready ? (
        <View style={[styles.list, { borderBottomColor: theme.line }]}>
          {GIRTHS.map((g) => (
            <View key={g} style={[styles.row, { borderTopColor: theme.line }]} accessible>
              <Text style={styles.flex}>{t(`morpho.girths.${g}`)}</Text>
              {girths[g] ? (
                <Text variant="number">{t('morpho.girths.about', { value: length(girths[g]) })}</Text>
              ) : (
                <Text tone="ink2">{t(hasSide || g === 'arm' ? 'morpho.girths.unseen' : 'morpho.girths.needSide')}</Text>
              )}
            </View>
          ))}
        </View>
      ) : (
        <Text tone="ink2">{t('morpho.girths.redo')}</Text>
      )}
      {ready && !hasSide ? <Button variant="secondary" label={t('morpho.girths.addSide')} onPress={onSide} /> : null}
      {ready ? (
        <Text variant="caption" tone="ink2">
          {t('morpho.girths.how')} {weighed ? t('morpho.girths.weighed') : t('morpho.girths.unweighed')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  flex: { flex: 1 },
  list: { borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 52, borderTopWidth: 1 },
});
