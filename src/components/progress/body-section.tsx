import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BodyModel } from '@/components/body3d/body-model';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { PagePadding } from '@/constants/theme';
import type { LibraryExercise } from '@/lib/exercises';
import { addDays, weekStart } from '@/lib/feed';
import { toHeat, zoneWork } from '@/lib/heat';
import type { Load } from '@/lib/muscle-load';
import { formatNumber } from '@/lib/workout-math';
import type { Zone } from '@/lib/zones';

const WEEKS = ['this', 'last'] as const;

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
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  // le mannequin tourne sur toute la largeur de l'écran
  bleed: { marginHorizontal: -PagePadding, paddingHorizontal: PagePadding },
  caption: { minHeight: 52, justifyContent: 'center' },
  center: { textAlign: 'center' },
});
