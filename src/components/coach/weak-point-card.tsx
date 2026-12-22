import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useExerciseLibrary } from '@/lib/exercises';
import { BALANCE_WEEKS, zoneSets, type Load } from '@/lib/muscle-load';
import { useUserWeakPoint, useWeakPoint, WEAK_LENGTHS, WEAK_ZONES, weakStatus, type WeakLength } from '@/lib/weak-point';
import type { Zone } from '@/lib/zones';

const WEEK = 7 * 24 * 3600 * 1000;
/** En dessous, le muscle est surtout peu travaillé : le dire avant de parler de point faible. */
const FEW_SETS = 6;

/** Mode « point faible » : choisir un muscle et une durée, puis suivre les semaines. */
export function WeakPointCard({ userId, loads }: { userId: string; loads: Load[] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const now = useNow(60000);
  const library = useExerciseLibrary((s) => s.exercises);
  const weak = useUserWeakPoint(userId);
  const status = weakStatus(weak, now);
  const [open, setOpen] = useState(false);
  const [zone, setZone] = useState<Zone | null>(null);
  const [weeks, setWeeks] = useState<WeakLength>(3);
  const perWeek = useMemo(() => {
    const recent = loads.filter((w) => w.endedAt >= now - BALANCE_WEEKS * WEEK);
    return recent.length ? zoneSets(recent, library) : null;
  }, [loads, library, now]);
  const sets = zone && perWeek ? Math.round((perWeek.get(zone) ?? 0) / BALANCE_WEEKS) : null;

  const show = () => {
    setZone(status && !status.done ? status.zone : null);
    setWeeks(status && !status.done ? status.weeks : 3);
    setOpen(true);
  };

  const sheet = (
    <Sheet visible={open} onClose={() => setOpen(false)} title={t('coach.weak.title')}>
      <View style={styles.sheet}>
        <Text tone="ink2">{t('coach.weak.hint')}</Text>
        <Text variant="label" tone="ink2">
          {t('coach.weak.choose')}
        </Text>
        <View style={styles.chips}>
          {WEAK_ZONES.map((z) => (
            <Choice key={z} label={t(`coach.zones.${z}`)} selected={zone === z} onPress={() => setZone(z)} />
          ))}
        </View>
        {sets !== null ? (
          <Text variant="caption" tone="ink2" accessibilityLiveRegion="polite">
            {t('coach.weak.setsNow', { count: sets })} {sets < FEW_SETS ? t('coach.weak.falseWeak') : ''}
          </Text>
        ) : null}
        <Text variant="label" tone="ink2">
          {t('coach.weak.howLong')}
        </Text>
        <View style={styles.chips}>
          {WEAK_LENGTHS.map((w) => (
            <Choice key={w} label={t('coach.weak.weeks', { count: w })} selected={weeks === w} onPress={() => setWeeks(w)} />
          ))}
        </View>
        <Button
          label={t('coach.weak.go')}
          disabled={!zone}
          onPress={() => {
            if (zone) useWeakPoint.getState().start(userId, zone, weeks);
            setOpen(false);
          }}
        />
        {weak ? (
          <Button
            variant="ghost"
            label={t('coach.weak.stop')}
            onPress={() => {
              useWeakPoint.getState().stop();
              setOpen(false);
            }}
          />
        ) : null}
      </View>
    </Sheet>
  );

  if (!status)
    return (
      <>
        <Pressable
          onPress={show}
          accessibilityRole="button"
          style={({ pressed }) => [styles.invite, { borderColor: theme.line, opacity: pressed ? 0.8 : 1 }]}>
          <Ionicons name="trending-up-outline" size={20} color={theme.accentText} />
          <View style={styles.flex}>
            <Text variant="bodyStrong">{t('coach.weak.start')}</Text>
            <Text variant="caption" tone="ink2">
              {t('coach.weak.startHint')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
        </Pressable>
        {sheet}
      </>
    );

  return (
    <>
      <Pressable onPress={status.done ? () => useWeakPoint.getState().stop() : show} accessibilityRole="button">
        <GlassCard style={styles.card}>
          <View style={styles.head}>
            <Ionicons name={status.done ? 'trophy-outline' : 'trending-up-outline'} size={20} color={theme.accentText} />
            <Text variant="bodyStrong" style={styles.flex}>
              {status.done ? t('coach.weak.done') : t('coach.weak.active', { zone: t(`coach.zones.${status.zone}`) })}
            </Text>
            <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.bold }}>
              {t(status.done ? 'coach.weak.close' : 'coach.weak.change')}
            </Text>
          </View>
          {status.done ? null : (
            <Text variant="label" tone="ink2">
              {t('coach.weak.weekOf', { week: status.week, weeks: status.weeks })}
            </Text>
          )}
          <Text variant="caption" tone="ink2">
            {t(status.done ? 'coach.weak.doneHint' : 'coach.weak.tip')}
          </Text>
        </GlassCard>
      </Pressable>
      {sheet}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: { gap: 12, paddingHorizontal: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  invite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  card: { gap: 8, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
