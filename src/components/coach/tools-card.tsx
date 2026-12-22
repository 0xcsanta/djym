import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RegionSheet } from '@/components/coach/coach-prompt';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { GuidedKind } from '@/lib/guided';

/** Raccourcis de l'onglet Séance : échauffement, étirements, séance personnalisée, techniques. */
export function ToolsCard() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const [kind, setKind] = useState<GuidedKind | null>(null);
  const tools: { icon: ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }[] = [
    { icon: 'flame-outline', label: t('coach.tools.warmup'), onPress: () => setKind('warmup') },
    { icon: 'body-outline', label: t('coach.tools.stretch'), onPress: () => setKind('stretch') },
    { icon: 'color-wand-outline', label: t('coach.tools.custom'), onPress: () => router.push('/custom-session') },
    { icon: 'flash-outline', label: t('coach.tools.techniques'), onPress: () => router.push('/techniques') },
  ];
  return (
    <View style={styles.wrap} accessibilityLabel={t('coach.tools.title')}>
      <View style={styles.grid}>
        {tools.map((x) => (
          <Pressable
            key={x.icon}
            onPress={x.onPress}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.tile,
              { backgroundColor: theme.glass, borderColor: theme.glassLine, opacity: pressed ? 0.8 : 1 },
            ]}>
            <Ionicons name={x.icon} size={22} color={theme.accentText} />
            <Text variant="label" style={styles.label} numberOfLines={2}>
              {x.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <RegionSheet kind={kind} onClose={() => setKind(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  label: { flex: 1, fontFamily: Fonts.semibold },
});
