import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GlassCard } from '@/components/ui/glass';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CYCLE_LENGTHS, cycleStatus, useCycle, useUserCycle } from '@/lib/cycle';

/** Où on en est dans le cycle : semaines, décharge, et relance à la fin. */
export function CycleCard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const cycle = useUserCycle(userId);
  const status = cycleStatus(cycle);
  const [open, setOpen] = useState(false);

  const sheet = (
    <Sheet visible={open} onClose={() => setOpen(false)} title={t('cycle.title')}>
      <Text tone="ink2" style={styles.hint}>
        {t('cycle.hint')}
      </Text>
      {CYCLE_LENGTHS.map((w) => (
        <SheetAction
          key={w}
          label={t('cycle.option', { weeks: w, work: w - 1 })}
          selected={cycle?.weeks === w && !status?.done}
          onPress={() => {
            useCycle.getState().start(userId, w);
            setOpen(false);
          }}
        />
      ))}
      {cycle ? (
        <SheetAction
          label={t('cycle.stop')}
          icon="close-circle-outline"
          onPress={() => {
            useCycle.getState().stop();
            setOpen(false);
          }}
        />
      ) : null}
    </Sheet>
  );

  if (!status) {
    return (
      <>
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.invite, { borderColor: theme.line, opacity: pressed ? 0.8 : 1 }]}>
          <Ionicons name="calendar-outline" size={20} color={theme.accentText} />
          <View style={styles.flex}>
            <Text variant="bodyStrong">{t('cycle.start')}</Text>
            <Text variant="caption" tone="ink2">
              {t('cycle.startHint')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
        </Pressable>
        {sheet}
      </>
    );
  }

  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button">
        <GlassCard style={styles.card}>
          <View style={styles.head}>
            <Ionicons
              name={status.done ? 'trophy-outline' : status.deload ? 'leaf-outline' : 'calendar-outline'}
              size={20}
              color={theme.accentText}
            />
            <Text variant="bodyStrong" style={styles.flex}>
              {status.done
                ? t('cycle.done')
                : status.deload
                  ? t('cycle.deloadTitle')
                  : t('cycle.weekOf', { week: status.week, weeks: status.weeks })}
            </Text>
            <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.bold }}>
              {status.done ? t('cycle.restart') : t('cycle.change')}
            </Text>
          </View>
          <View style={styles.weeks} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {Array.from({ length: status.weeks }, (_, i) => {
              const n = i + 1;
              const past = status.done || n < status.week;
              const now = !status.done && n === status.week;
              const isDeload = n === status.weeks;
              return (
                <View
                  key={n}
                  style={[
                    styles.week,
                    {
                      backgroundColor: past || now ? (isDeload ? theme.warmup : theme.primary) : theme.surface2,
                      opacity: now ? 1 : past ? 0.55 : 1,
                    },
                  ]}
                />
              );
            })}
          </View>
          <Text variant="caption" tone="ink2">
            {status.done ? t('cycle.doneHint') : status.deload ? t('cycle.deloadHint') : t('cycle.workHint')}
          </Text>
        </GlassCard>
      </Pressable>
      {sheet}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hint: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  invite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  card: { gap: 10, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weeks: { flexDirection: 'row', gap: 6 },
  week: { flex: 1, height: 8, borderRadius: 4 },
});
