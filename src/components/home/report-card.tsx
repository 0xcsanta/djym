import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { statsFor, type LoggedWorkout } from '@/lib/feed';
import { periodAt, type ReportKind } from '@/lib/report';

/** Accès aux rapports. En début de semaine ou de mois, met en avant celui qui vient de se terminer. */
export function ReportCard({ workouts }: { workouts: LoggedWorkout[] }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();

  const now = new Date();
  const ready = (kind: ReportKind) => {
    const { start, end } = periodAt(kind, now, -1);
    return statsFor(workouts, start, end).workouts > 0 ? { kind, start } : null;
  };
  const weekday = (now.getDay() + 6) % 7;
  const fresh = (now.getDate() <= 3 && ready('month')) || (weekday <= 1 && ready('week')) || null;
  const month = fresh ? new Intl.DateTimeFormat(i18n.language, { month: 'long' }).format(fresh.start) : '';

  return (
    <Pressable
      onPress={() => router.push(fresh ? `/report?kind=${fresh.kind}&offset=-1` : '/report')}
      accessibilityRole="button">
      <GlassCard style={styles.card}>
        <View style={[styles.icon, { backgroundColor: fresh ? theme.primary : theme.glassLine }]}>
          <Ionicons name="stats-chart" size={18} color={fresh ? theme.onPrimary : theme.ink} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">
            {fresh ? t(fresh.kind === 'month' ? 'report.readyMonth' : 'report.readyWeek', { month }) : t('report.entry')}
          </Text>
          <Text variant="caption" tone="ink2">
            {t('report.entryHint')}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.ink2} />
      </GlassCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
