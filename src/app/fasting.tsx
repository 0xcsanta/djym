import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { useFastingAllowed } from '@/components/nutrition/fasting-tile';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { FAST_AGO, FAST_HOURS, fastStatus, useFasting, type FastHours } from '@/lib/fasting';

/** Jeûne intermittent : le jeûne en cours, ou de quoi en commencer un, avec ses limites écrites en clair. */
export default function FastingScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const back = useBack('/nutrition');
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  const [weight, setWeight] = useState<number | null>(null);
  const now = useNow(30000);
  const { running, eating, allowed } = useFastingAllowed(userId, account?.birthYear ?? null, account?.heightCm ?? null, weight, now);
  const [hours, setHours] = useState<FastHours>(12);
  const [ago, setAgo] = useState(0);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    void fetchLatestWeight(userId).then(setWeight);
  }, [userId]);

  const clock = (ms: number) => new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(new Date(ms));

  if (running) {
    const st = fastStatus(running, now);
    const min = Math.floor(st.elapsedMs / 60000);
    return (
      <Page
        title={t('nutrition.fasting.title')}
        onBack={back}
        footer={<Button label={t(st.done ? 'nutrition.fasting.finish' : 'nutrition.fasting.stop')} onPress={() => useFasting.getState().stop()} />}>
        <View style={styles.live}>
          <Text variant="hero" tone={st.done ? 'okText' : 'ink'}>
            {st.done
              ? t('nutrition.fasting.done')
              : t('nutrition.fasting.duration', { h: Math.floor(min / 60), m: String(min % 60).padStart(2, '0') })}
          </Text>
          <Text tone="ink2">
            {st.done ? t('nutrition.fasting.eatNow') : t('nutrition.fasting.endsAt', { n: running.hours, time: clock(st.endsAt) })}
          </Text>
        </View>
        <View style={[styles.bar, { backgroundColor: theme.surface2 }]}>
          <View style={[styles.fill, { width: `${st.pct * 100}%`, backgroundColor: st.done ? theme.ok : theme.active }]} />
        </View>
        {st.done ? null : <Text tone="ink2">{t('nutrition.fasting.feelBad')}</Text>}
      </Page>
    );
  }

  if (!allowed)
    return (
      <Page title={t('nutrition.fasting.title')} onBack={back}>
        <Text tone="ink2">{account ? t('nutrition.fasting.notAllowed') : ''}</Text>
      </Page>
    );

  return (
    <Page
      title={t('nutrition.fasting.title')}
      onBack={back}
      footer={
        <>
          {eating ? (
            <Text variant="label" tone="ink2">
              {t('nutrition.fasting.tooSoon', { time: clock(eating) })}
            </Text>
          ) : null}
          <Button
            label={t('nutrition.fasting.start')}
            disabled={!ok || !!eating}
            onPress={() => userId && useFasting.getState().start(userId, hours, ago)}
          />
        </>
      }>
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

      <View style={styles.box}>
        <Text variant="bodyStrong">{t('nutrition.fasting.tipsTitle')}</Text>
        {(['protein', 'training', 'water', 'calories'] as const).map((k) => (
          <Text key={k} tone="ink2">
            {t(`nutrition.fasting.tips.${k}`)}
          </Text>
        ))}
      </View>

      <View style={styles.box}>
        <Text variant="bodyStrong">{t('nutrition.fasting.notFor')}</Text>
        <Text>{t('nutrition.fasting.notForList')}</Text>
      </View>
      <Checkbox checked={ok} onChange={setOk} accessibilityLabel={t('nutrition.fasting.confirm')}>
        <Text variant="label">{t('nutrition.fasting.confirm')}</Text>
      </Checkbox>
      <Text variant="caption" tone="ink2">
        {t('nutrition.fasting.local')}
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  live: { gap: Spacing.one },
  bar: { height: 10, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  box: { gap: 6, marginTop: Spacing.two },
});
