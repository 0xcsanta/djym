import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { GlassScreen } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Écran secondaire simple : retour, titre, texte d'introduction, contenu et pied fixe éventuel. */
export function CoachScreen({ title, intro, footer, children }: { title: string; intro: string; footer?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/train', params: { section: 'workout' } }));
  return (
    <GlassScreen>
      <View style={[styles.column, styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <Pressable onPress={back} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('coach.custom.back')} style={styles.back}>
          <Ionicons name="chevron-back" size={26} color={theme.accentText} />
        </Pressable>
      </View>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.column, styles.content, { paddingBottom: Spacing.five + (footer ? 0 : insets.bottom) }]}>
        <Text variant="display" accessibilityRole="header">
          {title}
        </Text>
        <Text tone="ink2">{intro}</Text>
        {children}
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { borderTopColor: theme.glassLine, backgroundColor: theme.bg, paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
          <View style={[styles.column, styles.footerInner]}>{footer}</View>
        </View>
      ) : null}
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { paddingHorizontal: Spacing.two },
  back: { width: TouchTarget, height: TouchTarget, justifyContent: 'center' },
  content: { gap: Spacing.three, paddingHorizontal: Spacing.three },
  footer: { borderTopWidth: 1, paddingTop: 12 },
  footerInner: { gap: Spacing.two, paddingHorizontal: Spacing.three },
});
