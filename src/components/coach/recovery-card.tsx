import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, Radius } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useExerciseLibrary } from '@/lib/exercises';
import { recovery, type Load } from '@/lib/muscle-load';

const HOUR = 3600 * 1000;

/** Muscles encore fatigués et muscles prêts, d'après les dernières séances. Rien tant qu'il n'y a pas de séance. */
export function RecoveryCard({ loads }: { loads: Load[] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const now = useNow(60000);
  const library = useExerciseLibrary((s) => s.exercises);
  const [open, setOpen] = useState(false);
  const list = useMemo(() => recovery(loads, library), [loads, library]);
  if (!list.length) return null;

  const tired = list.filter((r) => r.readyAt > now);
  const ready = list.filter((r) => r.readyAt <= now);
  const wait = (readyAt: number) => {
    const hours = Math.ceil((readyAt - now) / HOUR);
    return hours < 24
      ? t('coach.recovery.hours', { count: hours })
      : t('coach.recovery.days', { count: Math.ceil(hours / 24) });
  };

  return (
    <GlassCard style={styles.box}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.head}>
        <Ionicons name="battery-half-outline" size={20} color={theme.accentText} />
        <View style={styles.flex}>
          <Text variant="bodyStrong">{t('coach.recovery.title')}</Text>
          {open ? null : (
            <Text variant="caption" tone="ink2" numberOfLines={2}>
              {tired.length
                ? t('coach.recovery.tiredList', { zones: tired.map((r) => t(`coach.zones.${r.zone}`)).join(', ') })
                : t('coach.recovery.allReady')}
            </Text>
          )}
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={theme.ink2} />
      </Pressable>
      {open ? (
        <View style={styles.card}>
          {tired.length ? (
            <View style={styles.group}>
              <Text variant="caption" tone="ink2">
                {t('coach.recovery.tired')}
              </Text>
              <View style={styles.chips}>
                {tired.map((r) => (
                  <View key={r.zone} style={[styles.chip, { backgroundColor: theme.surface2 }]}>
                    <View style={[styles.dot, { backgroundColor: theme.warmup }]} />
                    <Text variant="label">{t(`coach.zones.${r.zone}`)}</Text>
                    <Text variant="caption" tone="ink2">
                      {wait(r.readyAt)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Text tone="ink2">{t('coach.recovery.allReady')}</Text>
          )}
          {ready.length ? (
            <View style={styles.group}>
              <Text variant="caption" tone="ink2">
                {t('coach.recovery.ready')}
              </Text>
              <View style={styles.chips}>
                {ready.map((r) => (
                  <View key={r.zone} style={[styles.chip, { backgroundColor: theme.doneRow }]}>
                    <Ionicons name="checkmark" size={14} color={theme.okText} />
                    <Text variant="label" style={{ fontFamily: Fonts.semibold }}>
                      {t(`coach.zones.${r.zone}`)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
          <Text variant="caption" tone="ink2">
            {t('coach.recovery.note')}
          </Text>
        </View>
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  box: { gap: 12, padding: 16 },
  card: { gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  group: { gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    minHeight: 32,
    borderRadius: Radius.pill,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
