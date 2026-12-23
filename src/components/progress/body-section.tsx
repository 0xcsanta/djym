import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { BodyModel } from '@/components/body3d/body-model';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import type { LibraryExercise } from '@/lib/exercises';
import { addDays, weekStart } from '@/lib/feed';
import { heatColor, toHeat, zoneWork } from '@/lib/heat';
import type { Load } from '@/lib/muscle-load';
import { formatNumber } from '@/lib/workout-math';
import type { Zone } from '@/lib/zones';

const WEEKS = ['this', 'last'] as const;
/** Muscles qu'on s'attend à travailler chaque semaine : les seuls signalés quand ils manquent. */
const MAIN: Zone[] = ['chest', 'back', 'quadriceps', 'hamstrings', 'glutes', 'side_shoulder', 'biceps', 'triceps', 'abs', 'calves'];

/** Le corps en 3D : ce qui a travaillé cette semaine s'allume, du blanc au rouge fluo. */
export function BodySection({ loads, library, female, now }: { loads: Load[]; library: LibraryExercise[]; female: boolean; now: number }) {
  const { t, i18n } = useTranslation();
  const { height } = useWindowDimensions();
  const [week, setWeek] = useState<(typeof WEEKS)[number]>('this');
  const [selected, setSelected] = useState<Zone | null>(null);

  const monday = weekStart(new Date(now)).getTime();
  const work = useMemo(() => {
    const from = week === 'this' ? monday : addDays(new Date(monday), -7).getTime();
    return zoneWork(loads, library, from, week === 'this' ? undefined : monday);
  }, [loads, library, week, monday]);
  const heat = useMemo(() => toHeat(work), [work]);

  const sets = (n: number) => t('progress.body.sets', { count: Math.max(1, Math.round(n)), n: formatNumber(n, i18n.language, 1) });
  const picked = selected ? work.find((w) => w.zone === selected) : null;
  const missing = MAIN.filter((z) => !work.some((w) => w.zone === z));
  const list = (zones: Zone[]) => zones.map((z, i) => (i ? t(`coach.zones.${z}`).toLowerCase() : t(`coach.zones.${z}`))).join(', ');
  const title = selected ? t(`coach.zones.${selected}`) : t('progress.body.title');
  const detail = selected
    ? picked
      ? sets(picked.sets)
      : t('progress.body.rested')
    : work.length
      ? t('progress.body.hint')
      : t(week === 'this' ? 'progress.body.none' : 'progress.body.noneLast');

  return (
    <View style={styles.section}>
      <TextTabs items={WEEKS.map((w) => ({ key: w, label: t(`progress.body.week.${w}`) }))} value={week} onChange={setWeek} />
      <View style={styles.bleed}>
        <BodyModel
          heat={heat}
          female={female}
          selected={selected}
          onSelect={(z) => setSelected((old) => (old === z ? null : z))}
          height={Math.round(Math.min(470, Math.max(340, height * 0.52)))}
          label={work.length ? t('progress.body.label', { muscles: work.map((w) => `${t(`coach.zones.${w.zone}`)} ${sets(w.sets)}`).join(', ') }) : t('progress.body.none')}
        />
      </View>

      <View style={styles.caption} accessibilityLiveRegion="polite">
        <Text variant="title" style={styles.center}>
          {title}
        </Text>
        <Text tone="ink2" style={styles.center}>
          {detail}
        </Text>
      </View>

      <View style={styles.legend} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text variant="caption" tone="ink2">
          {t('progress.body.cold')}
        </Text>
        <View style={styles.scale}>
          <Svg width="100%" height={10}>
            <Defs>
              <LinearGradient id="heat" x1="0" y1="0" x2="1" y2="0">
                {[0, 0.12, 0.5, 1].map((k) => (
                  <Stop key={k} offset={k} stopColor={heatColor(k)} />
                ))}
              </LinearGradient>
            </Defs>
            <Rect width="100%" height={10} rx={5} fill="url(#heat)" />
          </Svg>
        </View>
        <Text variant="caption" tone="ink2">
          {t('progress.body.hot')}
        </Text>
      </View>

      {work.length && missing.length ? (
        <Text variant="label" tone="ink2" style={styles.center}>
          {t(week === 'this' ? 'progress.body.missing' : 'progress.body.missed', { muscles: list(missing) })}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  // le mannequin tourne sur toute la largeur de l'écran
  bleed: { marginHorizontal: -PagePadding, paddingHorizontal: PagePadding },
  caption: { minHeight: 52, justifyContent: 'center' },
  center: { textAlign: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2 },
  scale: { flex: 1, height: 10 },
});
