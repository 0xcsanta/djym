import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BodyModel } from '@/components/body3d/body-model';
import { MuscleBars } from '@/components/home/muscle-bars';
import { Section } from '@/components/progress/insights';
import { Text } from '@/components/ui/text';
import { PagePadding } from '@/constants/theme';
import type { BodyScene } from '@/lib/body-scene';
import type { LibraryExercise } from '@/lib/exercises';
import type { LoggedWorkout } from '@/lib/feed';
import { toHeat, zoneWork } from '@/lib/heat';
import { toLoads } from '@/lib/muscle-load';
import type { ReportKind } from '@/lib/report';
import { formatNumber } from '@/lib/workout-math';
import { ZONES, type Zone } from '@/lib/zones';

type Props = {
  kind: ReportKind;
  list: LoggedWorkout[];
  before: LoggedWorkout[];
  /** durée de la période en semaines : sur un mois, on parle en séries par semaine */
  weeks: number;
  library: LibraryExercise[];
  female: boolean;
  onScene: (scene: BodyScene | null) => void;
};

/** Ce qui a travaillé pendant la période : le corps, puis les séries de chaque muscle. */
export function MusclesTab({ kind, list, before, weeks, library, female, onScene }: Props) {
  const { t, i18n } = useTranslation();
  const { height } = useWindowDimensions();
  const [selected, setSelected] = useState<Zone | null>(null);
  const round = (n: number) => Math.round(n * 10) / 10;
  const work = zoneWork(toLoads(list), library, 0, Infinity, weeks);
  const past = new Map(zoneWork(toLoads(before), library, 0, Infinity, weeks).map((w) => [w.zone, round(w.sets)]));
  const name = (z: Zone) => t(`coach.zones.${z}`);
  const sets = (n: number) => t('progress.body.sets', { count: Math.max(1, Math.round(n)), n: formatNumber(n, i18n.language, 1) });
  const picked = selected ? work.find((w) => w.zone === selected) : null;

  return (
    <>
      <View style={styles.bleed}>
        <BodyModel
          heat={toHeat(work)}
          female={female}
          onScene={onScene}
          selected={selected}
          onSelect={(z) => setSelected((old) => (old === z ? null : z))}
          height={Math.round(Math.min(430, Math.max(320, height * 0.48)))}
          label={t('progress.body.label', { muscles: work.map((w) => `${name(w.zone)} ${sets(w.sets)}`).join(', ') })}
        />
      </View>
      <View accessibilityLiveRegion="polite">
        <Text variant="title" style={styles.center}>
          {selected ? name(selected) : t('progress.body.title')}
        </Text>
        <Text tone="ink2" style={styles.center}>
          {selected ? (picked ? sets(picked.sets) : t('progress.body.rested')) : t('progress.body.hint')}
        </Text>
      </View>
      <Section title={t(`report.${kind}.muscles`)} hint={t('report.muscles.hint')}>
        <View style={styles.bars}>
          <MuscleBars
            limit={ZONES.length}
            muscles={work.map((w) => ({
              muscle: w.zone,
              label: name(w.zone),
              sets: round(w.sets),
              ...(before.length ? { before: past.get(w.zone) ?? 0 } : {}),
            }))}
          />
        </View>
        {before.length ? (
          <Text variant="caption" tone="ink2">
            {t(`report.${kind}.compared`)}
          </Text>
        ) : null}
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -PagePadding, paddingHorizontal: PagePadding },
  center: { textAlign: 'center' },
  bars: { gap: 10 },
});
