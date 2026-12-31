import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { halves } from '@/lib/meal-catalog';

const MAX = 4;

/** Taille de sa part d'une recette, par demi-parts. */
export function ServingStepper({ parts, onChange }: { parts: number; onChange: (parts: number) => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <Text variant="bodyStrong">{t('nutrition.catalog.partsLabel')}</Text>
        <Text variant="caption" tone="ink2">
          {t('nutrition.catalog.partsHint')}
        </Text>
      </View>
      <IconButton icon="remove" size={24} label={t('nutrition.catalog.less')} disabled={parts <= 0.5} onPress={() => onChange(parts - 0.5)} />
      <View accessibilityLiveRegion="polite">
        <Text variant="heading" style={styles.count}>
          {halves(parts)}
        </Text>
      </View>
      <IconButton icon="add" size={24} label={t('nutrition.catalog.plus')} disabled={parts >= MAX} onPress={() => onChange(parts + 0.5)} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', marginRight: -10 },
  count: { minWidth: 40, textAlign: 'center' },
});
