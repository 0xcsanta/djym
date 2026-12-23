import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Section } from '@/components/progress/insights';
import { Shares, Stats, type Stat } from '@/components/report/parts';
import { GymArt, type GymArtName } from '@/components/ui/gym-art';
import { Row, Rows } from '@/components/ui/list';
import { Text } from '@/components/ui/text';
import type { ThemeColor } from '@/constants/theme';
import { useWeight } from '@/hooks/use-weight';
import type { ExerciseChange, Report } from '@/lib/report';
import { REP_RANGES, SET_KINDS, type Details, type RepRange } from '@/lib/report-details';
import { formatNumber } from '@/lib/workout-math';

const SHOWN = 5;
/** en dessous de 1 %, on parle de charge stable */
const STABLE = 0.01;
const RANGE_ART: Record<RepRange, GymArtName> = { strength: 'strength', muscle: 'gain', endurance: 'endurance' };

type Props = {
  report: Report;
  details: Details;
  ratio: { exerciseId: string; ratio: number } | null;
  nameOf: (id: string) => string;
  setText: (c: ExerciseChange) => string;
  gainText: (c: ExerciseChange) => string;
};

const signed = (v: number, text: string) => `${v > 0 ? '+' : '−'}${text}`;
const gainOf = (c: ExerciseChange) => c.value / (c.before ?? c.value) - 1;

/** Records, charges et façon de s'entraîner. */
export function StrengthTab({ report, details, ratio, nameOf, setText, gainText }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const router = useRouter();
  const weight = useWeight();
  const { records, changes, period } = report;
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const compared = records.length + changes.length;
  const up = records.length + changes.filter((c) => gainOf(c) >= STABLE).length;
  const items: Stat[] = [{ art: 'trophy', value: String(records.length), label: t('report.stats.records', { count: records.length }) }];
  if (compared) items.push({ art: 'target', value: t('report.stats.of', { n: up, total: compared }), label: t('report.stats.up') });
  if (details.heaviest)
    items.push({
      art: 'strength',
      value: weight.text(details.heaviest.set.weight_kg ?? 0),
      label: t('report.stats.heaviest'),
      change: nameOf(details.heaviest.exerciseId),
    });
  if (ratio)
    items.push({ art: 'scale', value: `${formatNumber(ratio.ratio, lang, 1)} ×`, label: t('report.stats.ratio'), change: nameOf(ratio.exerciseId) });

  const toExercise = (id: string) => router.push({ pathname: '/exercise/[id]', params: { id } });
  const more = (key: string, total: number) =>
    total > SHOWN && !open[key] ? (
      <Row label={t('report.showAll', { count: total })} tone="accentText" trailing={null} onPress={() => setOpen((o) => ({ ...o, [key]: true }))} />
    ) : null;
  const cut = <T,>(key: string, list: T[]) => (open[key] ? list : list.slice(0, SHOWN));
  const line = (c: ExerciseChange, value: string, tone: ThemeColor) => (
    <Row key={c.exerciseId} label={nameOf(c.exerciseId)} hint={setText(c)} value={value} valueTone={tone} trailing={null} onPress={() => toExercise(c.exerciseId)} />
  );

  const ranged = REP_RANGES.reduce((a, r) => a + details.ranges[r], 0);
  const kinds = SET_KINDS.filter((k) => details.kinds[k] > 0);

  return (
    <>
      <Stats items={items} />

      <Section
        title={t('report.records')}
        hint={records.length ? undefined : t(report.hasHistory ? `report.${period.kind}.noRecord` : 'report.noHistory')}>
        {records.length ? (
          <Rows last>
            {cut('records', records).map((r) => line(r, gainText(r), 'record'))}
            {more('records', records.length)}
          </Rows>
        ) : null}
      </Section>

      {changes.length ? (
        <Section title={t('report.changes')} hint={t(`report.${period.kind}.changesHint`)}>
          <Rows last>
            {cut('changes', changes).map((c) => {
              const d = gainOf(c);
              const stable = Math.abs(d) < STABLE;
              return line(c, stable ? t('report.stable') : signed(d, `${formatNumber(Math.abs(d) * 100, lang, 0)} %`), !stable && d > 0 ? 'okText' : 'ink2');
            })}
            {more('changes', changes.length)}
          </Rows>
        </Section>
      ) : null}

      {ranged ? (
        <Section title={t('report.ranges.title')} hint={t('report.ranges.hint')}>
          <Shares
            items={REP_RANGES.map((r) => ({
              key: r,
              figure: <GymArt name={RANGE_ART[r]} size={40} />,
              label: t(`report.ranges.${r}`),
              hint: t(`report.ranges.${r}Reps`),
              value: `${Math.round((details.ranges[r] / ranged) * 100)} %`,
              part: details.ranges[r] / ranged,
            }))}
          />
          {kinds.length ? (
            <Text variant="label" tone="ink2">
              {t('report.kinds.also', { list: kinds.map((k) => t(`report.kinds.${k}`, { count: details.kinds[k] })).join(', ') })}
            </Text>
          ) : null}
        </Section>
      ) : null}

      {details.top.length ? (
        <Section title={t('report.top')}>
          <Rows last>
            {cut('top', details.top).map((e) => (
              <Row
                key={e.exerciseId}
                label={nameOf(e.exerciseId)}
                hint={e.volume ? t('report.topVolume', { volume: weight.short(e.volume) }) : undefined}
                value={t('today.sets', { count: e.sets })}
                valueTone="ink"
                trailing={null}
                onPress={() => toExercise(e.exerciseId)}
              />
            ))}
            {more('top', details.top.length)}
          </Rows>
        </Section>
      ) : null}
    </>
  );
}
