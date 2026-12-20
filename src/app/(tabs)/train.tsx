import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ExercisesPanel } from '@/components/train/exercises-panel';
import { RoutinesPanel } from '@/components/train/routines-panel';
import { WorkoutPanel } from '@/components/train/workout-panel';
import { glassBlur, ScreenGlow, useGlow } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TRAIN_SECTIONS = ['workout', 'routines', 'exercises'] as const;
type TrainSection = (typeof TRAIN_SECTIONS)[number];

const isSection = (v: unknown): v is TrainSection => TRAIN_SECTIONS.includes(v as TrainSection);

/**
 * Onglet Entraînement : Séance, Routines et Exercices réunis, avec un sélecteur en haut.
 * La section est dans l'adresse (?section=routines) pour pouvoir y revenir depuis un autre écran.
 */
export default function TrainScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const glow = useGlow(18);
  const params = useLocalSearchParams<{ section?: string }>();
  const section: TrainSection = isSection(params.section) ? params.section : 'routines';
  // une section n'est montée qu'à sa première visite, puis gardée (recherche et défilement conservés)
  const [visited, setVisited] = useState<TrainSection[]>([section]);
  if (!visited.includes(section)) setVisited([...visited, section]);

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <View style={[styles.header, { paddingTop: insets.top + Spacing.three }]}>
        <Text variant="display" accessibilityRole="header">
          {t('train.title')}
        </Text>
        <View
          style={[styles.segment, glassBlur, { backgroundColor: theme.glass, borderColor: theme.glassLine, borderTopColor: theme.glassEdge }]}
          accessibilityRole="tablist">
          {TRAIN_SECTIONS.map((s) => {
            const on = s === section;
            return (
              <Pressable
                key={s}
                onPress={() => router.setParams({ section: s })}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.segmentItem, on ? [glow, { backgroundColor: theme.primary }] : null]}>
                <Text
                  variant="label"
                  numberOfLines={1}
                  style={{ color: on ? theme.onPrimary : theme.ink2, fontFamily: on ? Fonts.bold : Fonts.semibold }}>
                  {t(`tabs.${s}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {TRAIN_SECTIONS.filter((s) => visited.includes(s)).map((s) => (
        <View key={s} style={[styles.flex, s !== section ? styles.hidden : null]}>
          {s === 'workout' ? <WorkoutPanel /> : s === 'routines' ? <RoutinesPanel /> : <ExercisesPanel />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: 'none' },
  header: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 999, borderWidth: 1, gap: 4 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
});
