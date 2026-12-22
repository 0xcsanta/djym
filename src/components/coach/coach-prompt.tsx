import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { primeBeep } from '@/lib/beep';
import { guidedMinutes, stretchSteps, warmupSteps, type GuidedKind } from '@/lib/guided';
import { usePrefs } from '@/lib/prefs';
import { REGION_ZONES, regionOf, type Region, type Zone } from '@/lib/zones';

const REGIONS: Region[] = ['upper', 'lower', 'full'];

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
  const theme = useTheme();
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
              <Button key={r} variant="secondary" label={`${t('coach.prompt.yes')}, ${t(`coach.prompt.regionIn.${r}`)}`} onPress={() => go(r)} />
            ))}
          </View>
        ) : (
          <Button
            label={t('coach.prompt.yes')}
            icon={<Ionicons name={warmup ? 'flame' : 'body'} size={20} color={theme.onPrimary} />}
            onPress={() => go()}
          />
        )}
        <Button variant={warmup && !region ? 'ghost' : 'secondary'} label={t('coach.prompt.no')} onPress={onClose} />
        <Button
          variant="ghost"
          label={t('coach.prompt.never')}
          onPress={() => {
            usePrefs.getState().setPrompt(warmup ? 'warmupPrompt' : 'stretchPrompt', false);
            onClose();
          }}
        />
        <Text variant="caption" tone="ink2" style={styles.center}>
          {t('coach.prompt.neverHint')}
        </Text>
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
      {REGIONS.map((r) => (
        <SheetAction
          key={r}
          label={t(`coach.regions.${r}`)}
          onPress={() => {
            onClose();
            if (kind) open(kind, kind === 'warmup' ? { region: r } : { zones: REGION_ZONES[r] });
          }}
        />
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12, paddingHorizontal: Spacing.three, paddingTop: Spacing.one },
  regions: { gap: Spacing.two },
  center: { textAlign: 'center' },
});
