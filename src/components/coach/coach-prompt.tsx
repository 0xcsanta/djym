import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RoutineFigure } from '@/components/routine/routine-figure';
import { Button } from '@/components/ui/button';
import { PictureChoice, PictureChoices } from '@/components/ui/picture-choice';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing, TouchTarget } from '@/constants/theme';
import { primeBeep } from '@/lib/beep';
import { guidedMinutes, stretchSteps, warmupSteps, type GuidedKind } from '@/lib/guided';
import { usePrefs } from '@/lib/prefs';
import { REGION_ZONES, regionOf, ZONES, type Region, type Zone } from '@/lib/zones';

const REGIONS: Region[] = ['upper', 'lower', 'full'];
const LOWER: Zone[] = ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'];
/** muscles allumés sur le dessin de chaque partie du corps */
const LIT: Record<Region, Zone[]> = { upper: ZONES.filter((z) => !LOWER.includes(z)), lower: LOWER, full: [...ZONES] };

/** Ouvre l'échauffement ou les étirements guidés. */
export function useOpenGuided() {
  const router = useRouter();
  return (kind: GuidedKind, opts: { region?: Region; zones?: Zone[]; workout?: boolean }) => {
    primeBeep(); // iPhone : le son des minuteurs n'est autorisé qu'après un geste
    router.push({
      pathname: '/guided',
      params: {
        kind,
        ...(opts.region ? { region: opts.region } : {}),
        ...(opts.zones?.length ? { zones: [...new Set(opts.zones)].join(',') } : {}),
        ...(opts.workout ? { workout: '1' } : {}),
      },
    });
  };
}

/**
 * « Veux-tu t'échauffer / t'étirer avec l'app ? » : oui, non, ne plus me proposer.
 * `zones` : muscles de la séance. S'ils ne sont pas connus (séance vide), on demande la partie du corps.
 */
export function CoachPrompt({ kind, visible, zones, onClose }: { kind: GuidedKind; visible: boolean; zones: Zone[]; onClose: () => void }) {
  const { t } = useTranslation();
  const open = useOpenGuided();
  const region = regionOf(zones);
  const warmup = kind === 'warmup';

  const go = (r?: Region) => {
    onClose();
    open(kind, warmup ? { region: r ?? region ?? 'full', workout: true } : { zones: zones.length ? zones : REGION_ZONES[r ?? 'full'] });
  };

  const body = warmup
    ? region
      ? t('coach.prompt.warmupBody', { minutes: guidedMinutes(warmupSteps(region)), region: t(`coach.prompt.regionIn.${region}`) })
      : t('coach.prompt.warmupBodyEmpty')
    : t('coach.prompt.stretchBody', { minutes: guidedMinutes(stretchSteps(zones)) });

  return (
    <Sheet visible={visible} onClose={onClose} title={t(warmup ? 'coach.prompt.warmupTitle' : 'coach.prompt.stretchTitle')}>
      <View style={styles.body}>
        <Text tone="ink2">{body}</Text>
        {warmup && !region ? (
          <View style={styles.regions}>
            <Text variant="label" tone="ink2">
              {t('coach.prompt.chooseRegion')}
            </Text>
            {REGIONS.map((r) => (
              <RegionChoice key={r} region={r} onPress={() => go(r)} />
            ))}
          </View>
        ) : (
          <Button label={t('coach.prompt.yes')} onPress={() => go()} />
        )}
        <Button variant="ghost" label={t('coach.prompt.no')} onPress={onClose} />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            usePrefs.getState().setPrompt(warmup ? 'warmupPrompt' : 'stretchPrompt', false);
            onClose();
          }}
          style={({ pressed }) => [styles.never, pressed && { opacity: 0.6 }]}>
          <Text variant="caption" tone="ink2" style={styles.center}>
            {t('coach.prompt.never')}
          </Text>
        </Pressable>
      </View>
    </Sheet>
  );
}

/** Choix de la partie du corps, quand on lance un échauffement ou des étirements à la main. */
export function RegionSheet({ kind, onClose }: { kind: GuidedKind | null; onClose: () => void }) {
  const { t } = useTranslation();
  const open = useOpenGuided();
  return (
    <Sheet visible={!!kind} onClose={onClose} title={t('coach.prompt.chooseRegion')}>
      <PictureChoices inset>
        {REGIONS.map((r) => (
          <RegionChoice
            key={r}
            region={r}
            onPress={() => {
              onClose();
              if (kind) open(kind, kind === 'warmup' ? { region: r } : { zones: REGION_ZONES[r] });
            }}
          />
        ))}
      </PictureChoices>
    </Sheet>
  );
}

/** Une partie du corps : elle est allumée sur la silhouette. */
function RegionChoice({ region, onPress }: { region: Region; onPress: () => void }) {
  const { t } = useTranslation();
  return <PictureChoice figure={<RoutineFigure zones={LIT[region]} height={96} />} label={t(`coach.regions.${region}`)} onPress={onPress} />;
}

const styles = StyleSheet.create({
  body: { gap: 12, paddingHorizontal: PagePadding, paddingTop: Spacing.one },
  never: { minHeight: TouchTarget, justifyContent: 'center' },
  regions: { gap: Spacing.two },
  center: { textAlign: 'center' },
});
