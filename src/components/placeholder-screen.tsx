import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Section = 'home' | 'workout' | 'routines' | 'exercises' | 'profile';

/** Écran provisoire : sera remplacé écran par écran. */
export function PlaceholderScreen({ section, children }: { section: Section; children?: ReactNode }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.four }]}>
        <Text variant="title">{t(`${section}.title`)}</Text>
        <Text tone="ink2">{t(`${section}.subtitle`)}</Text>
        <View style={[styles.badge, { backgroundColor: theme.surface2 }]}>
          <Text variant="label">{t('common.comingSoon')}</Text>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.five,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  badge: {
    alignSelf: 'flex-start',
    marginTop: Spacing.three,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
});
