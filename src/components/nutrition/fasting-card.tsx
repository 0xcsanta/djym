import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { GlassCard } from '@/components/ui/glass';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { isSurelyAdult } from '@/lib/account';
import { FAST_AGO, FAST_HOURS, fastStatus, isUnderweight, useFasting, type FastHours } from '@/lib/fasting';

type Props = { userId: string; birthYear: number | null; heightCm: number | null; weightKg: number | null };

/** Jeûne intermittent : facultatif, discret, invisible pour les mineurs et les personnes trop maigres. */
export function FastingCard({ userId, birthYear, heightCm, weightKg }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const mine = useFasting((s) => s.userId === userId);
  const fast = useFasting((s) => s.fast);
  const eatUntil = useFasting((s) => s.eatUntil);
  const [open, setOpen] = useState(false);
  const now = useNow(30000);

  const running = mine ? fast : null;
  if (!running && (!isSurelyAdult(birthYear) || isUnderweight(weightKg, heightCm))) return null;

  const clock = (ms: number) =>
    new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
  const duration = (ms: number) => {
    const min = Math.floor(ms / 60000);
    return t('nutrition.fasting.duration', { h: Math.floor(min / 60), m: String(min % 60).padStart(2, '0') });
  };

  if (running) {
    const st = fastStatus(running, now);
    return (
      <GlassCard style={styles.card}>
        <View style={styles.head}>
          <Ionicons name={st.done ? 'checkmark-circle' : 'time-outline'} size={20} color={st.done ? theme.okText : theme.accentText} />
          <Text variant="heading" style={styles.flex}>
            {t('nutrition.fasting.title')}
          </Text>
          <Text variant="label" tone="ink2">
            {t('nutrition.fasting.hours', { n: running.hours })}
          </Text>
        </View>
        <Text variant="number" tone={st.done ? 'okText' : 'ink'}>
          {st.done ? t('nutrition.fasting.done') : duration(st.elapsedMs)}
        </Text>
        <View style={[styles.bar, { backgroundColor: theme.surface2 }]}>
          <View style={[styles.fill, { width: `${st.pct * 100}%`, backgroundColor: st.done ? theme.ok : theme.primary }]} />
        </View>
        <Text variant="caption" tone="ink2">
          {st.done ? t('nutrition.fasting.eatNow') : t('nutrition.fasting.endsAt', { time: clock(st.endsAt) })}
        </Text>
        {st.done ? null : (
          <Text variant="caption" tone="ink2">
            {t('nutrition.fasting.feelBad')}
          </Text>
        )}
        <Button
          variant={st.done ? 'primary' : 'secondary'}
          label={t(st.done ? 'nutrition.fasting.finish' : 'nutrition.fasting.stop')}
          onPress={() => useFasting.getState().stop()}
        />
      </GlassCard>
    );
  }

  const eating = mine && eatUntil && eatUntil > now ? eatUntil : null;
  return (
    <GlassCard>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={styles.head}>
        <Ionicons name="time-outline" size={20} color={theme.accentText} />
        <View style={styles.flex}>
          <Text variant="bodyStrong">{t('nutrition.fasting.title')}</Text>
          <Text variant="caption" tone="ink2">
            {eating ? t('nutrition.fasting.eating', { time: clock(eating) }) : t('nutrition.fasting.optional')}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
      </Pressable>
      {open ? <SetupSheet userId={userId} eatingUntil={eating ? clock(eating) : null} onClose={() => setOpen(false)} /> : null}
    </GlassCard>
  );
}

function SetupSheet({ userId, eatingUntil, onClose }: { userId: string; eatingUntil: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [hours, setHours] = useState<FastHours>(12);
  const [ago, setAgo] = useState(0);
  const [ok, setOk] = useState(false);
  return (
    <Sheet visible onClose={onClose} title={t('nutrition.fasting.title')}>
      <View style={styles.sheet}>
        <Text>{t('nutrition.fasting.what')}</Text>
        <Text tone="ink2">{t('nutrition.fasting.truth')}</Text>

        <Text variant="bodyStrong">{t('nutrition.fasting.length')}</Text>
        <View style={styles.chips}>
          {FAST_HOURS.map((h) => (
            <Choice key={h} label={t('nutrition.fasting.hours', { n: h })} selected={h === hours} onPress={() => setHours(h)} />
          ))}
        </View>
        <Text variant="caption" tone="ink2">
          {t(`nutrition.fasting.hint${hours}`)}
        </Text>

        <Text variant="bodyStrong">{t('nutrition.fasting.lastMeal')}</Text>
        <View style={styles.chips}>
          {FAST_AGO.map((h) => (
            <Choice key={h} label={h ? t('nutrition.fasting.ago', { n: h }) : t('nutrition.fasting.now')} selected={h === ago} onPress={() => setAgo(h)} />
          ))}
        </View>

        <View style={[styles.box, { backgroundColor: theme.surface2 }]}>
          <Text variant="bodyStrong">{t('nutrition.fasting.tipsTitle')}</Text>
          {(['protein', 'training', 'water', 'calories'] as const).map((k) => (
            <Text key={k} variant="caption" tone="ink2">
              • {t(`nutrition.fasting.tips.${k}`)}
            </Text>
          ))}
        </View>

        <View style={[styles.box, { borderColor: theme.danger, borderWidth: 1 }]}>
          <Text variant="bodyStrong">{t('nutrition.fasting.notFor')}</Text>
          <Text variant="caption">{t('nutrition.fasting.notForList')}</Text>
        </View>
        <Checkbox checked={ok} onChange={setOk} accessibilityLabel={t('nutrition.fasting.confirm')}>
          <Text variant="label">{t('nutrition.fasting.confirm')}</Text>
        </Checkbox>

        {eatingUntil ? (
          <Text variant="label" tone="ink2">
            {t('nutrition.fasting.tooSoon', { time: eatingUntil })}
          </Text>
        ) : null}
        <Button
          label={t('nutrition.fasting.start')}
          disabled={!ok || !!eatingUntil}
          onPress={() => {
            useFasting.getState().start(userId, hours, ago);
            onClose();
          }}
        />
        <Text variant="caption" tone="ink2">
          {t('nutrition.fasting.local')}
        </Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: TouchTarget },
  bar: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
  sheet: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  box: { gap: 6, padding: 12, borderRadius: Radius.md },
});
