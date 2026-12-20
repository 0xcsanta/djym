import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pick, PROGRAMS, type Program } from '@/lib/programs';

export const GOAL_ICONS: Record<Program['goal'], keyof typeof Ionicons.glyphMap> = {
  muscle: 'barbell',
  strength: 'trophy',
  home: 'home',
  glutes: 'flame',
};

/** Catalogue de programmes (onglet Entraînement > Routines). */
export function ProgramList() {
  const { t } = useTranslation();

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text variant="title" accessibilityRole="header">
          {t('programs.title')}
        </Text>
        <Text tone="ink2">{t('programs.subtitle')}</Text>
      </View>
      <View style={styles.grid}>
        {PROGRAMS.map((p) => (
          <ProgramCard key={p.id} program={p} />
        ))}
      </View>
    </View>
  );
}

function ProgramCard({ program }: { program: Program }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const name = pick(program.name, i18n.language);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/program/[id]', params: { id: program.id } })}
      accessibilityRole="button"
      accessibilityLabel={t('programs.open', { name })}
      style={({ pressed }) => [styles.cell, { opacity: pressed ? 0.85 : 1 }]}>
      <GlassCard style={styles.card}>
        <View style={styles.top}>
          <View style={[styles.icon, { backgroundColor: theme.tabActive }]}>
            <Ionicons name={GOAL_ICONS[program.goal]} size={20} color={theme.accentText} />
          </View>
          <View style={styles.flex}>
            <Text variant="heading" style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text variant="caption" tone="ink2">
              {t(`programs.goal.${program.goal}`)} · {t(`programs.level.${program.level}`)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
        </View>
        <Text tone="ink2" numberOfLines={2} style={styles.summary}>
          {pick(program.summary, i18n.language)}
        </Text>
        <View style={styles.pills}>
          <Pill label={t('programs.days', { count: program.days })} />
          <Pill label={t('programs.routines', { count: program.routines.length })} />
          <Pill label={t('programs.minutes', { count: program.minutes })} />
        </View>
      </GlassCard>
    </Pressable>
  );
}

export function Pill({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: theme.glassLine }]}>
      <Text variant="caption" style={{ color: theme.ink, fontFamily: Fonts.semibold }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.three, marginTop: Spacing.five },
  heading: { gap: Spacing.one },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  cell: { flexGrow: 1, flexBasis: 280 },
  card: { gap: Spacing.two, padding: 16, height: '100%' },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  icon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  name: { fontFamily: Fonts.bold },
  summary: { lineHeight: 21 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: Radius.pill },
});
