import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { PointsEditor } from '@/components/morphology/points-editor';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { Colors, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Sex } from '@/lib/account';
import { JOINTS, toCentimeters, type Figure, type Ratios, type Reading, type Spot } from '@/lib/morpho-measure';
import { PHOTO_TRAITS, type MorphoProfile, type PhotoTrait } from '@/lib/morpho-rules';

type Props = {
  readings: Record<PhotoTrait, Reading>;
  /** profil retenu, corrections comprises */
  profile: MorphoProfile;
  figure: Figure | null;
  /** photo gardée en mémoire le temps de la page, sinon les points seuls */
  picture: string | null;
  /** échelle lue sur la photo (voir toCentimeters) */
  tall: number | null;
  /** sans la taille, pas de centimètres */
  heightCm: number | null;
  sex: Sex | null | undefined;
  /** points corrigés à la main */
  onFigure: (figure: Figure) => void;
};

const percent = (ratio: number) => Math.round(ratio * 100);

/** Ce que la photo a donné : les points posés, les six mesures, et ce que chacune veut dire. */
export function PhotoResult({ readings, profile, figure, picture, tall, heightCm, sex, onFigure }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const inches = i18n.language.startsWith('en');
  const [chosen, setChosen] = useState<'length' | 'percent' | null>(null);
  const unit = chosen ?? (heightCm ? 'length' : 'percent');
  const lower = (text: string) => text.toLocaleLowerCase(i18n.language);
  const byGap = [...PHOTO_TRAITS].sort((a, b) => Math.abs(readings[b].position) - Math.abs(readings[a].position));
  const marked = byGap.filter((trait) => readings[trait].level !== 'mid');
  // on ouvre sur ce qui s'écarte le plus de la moyenne
  const [selected, setSelected] = useState<PhotoTrait>(byGap[0]);
  const [moving, setMoving] = useState(false);

  const name = (trait: PhotoTrait) => t(`morpho.traits.${trait}.name`);
  const level = (trait: PhotoTrait, of = readings[trait].level) => t(`morpho.traits.${trait}.levels.${of}`);
  const reading = readings[selected];

  const all = (key: 'ratio' | 'mean') => Object.fromEntries(PHOTO_TRAITS.map((k) => [k, readings[k][key]])) as Ratios;
  const { mine, usual } = heightCm ? toCentimeters(all('ratio'), all('mean'), sex, heightCm, tall) : { mine: null, usual: null };
  const length = (cm: number) => t('morpho.photo.lengthValue', { value: Math.round(inches ? cm / 2.54 : cm) });
  const share = (ratio: number) => t('morpho.photo.percent', { value: percent(ratio) });
  const answer = profile[selected];
  const item = (trait: PhotoTrait) => {
    const text = lower(t('morpho.photo.item', { name: name(trait), level: level(trait) }));
    return text.charAt(0).toLocaleUpperCase(i18n.language) + text.slice(1);
  };
  const list = marked.map((trait) => lower(item(trait))).join(', ');

  return (
    <>
      <Text variant="title" accessibilityRole="header">
        {marked.length ? t('morpho.photo.standOut', { list }) : t('morpho.photo.nothing')}
      </Text>

      <Segmented
        small
        items={[
          { key: 'length', label: t('morpho.photo.lengthUnit'), name: t('morpho.photo.lengthName') },
          { key: 'percent', label: '%', name: t('morpho.photo.percentName') },
        ]}
        value={unit}
        onChange={setChosen}
      />
      {unit === 'length' && !heightCm ? (
        <View style={styles.detail}>
          <Text tone="ink2">{t('morpho.photo.needHeight')}</Text>
          <Button variant="secondary" label={t('morpho.photo.addHeight')} onPress={() => router.push('/onboarding?edit=1')} />
        </View>
      ) : null}
      {figure ? null : <Text tone="ink2">{t('morpho.photo.old')}</Text>}
      <View style={styles.board}>
        {figure ? (
          <View style={styles.left}>
            <Points figure={figure} picture={picture} selected={selected} label={t('morpho.photo.figure')} />
          </View>
        ) : null}
        <View style={styles.right}>
          {PHOTO_TRAITS.map((trait) => {
            const on = trait === selected;
            const { ratio, mean, level: found } = readings[trait];
            return (
              <Pressable
                key={trait}
                onPress={() => setSelected(trait)}
                accessibilityRole="button"
                aria-pressed={on}
                style={({ pressed }) => [
                  styles.measure,
                  { borderColor: on ? theme.active : 'transparent', backgroundColor: theme.surface, opacity: pressed ? 0.6 : 1 },
                ]}>
                <Text variant="caption" tone={on ? 'ink' : 'ink2'}>
                  {found === 'mid' ? name(trait) : item(trait)}
                </Text>
                <View style={styles.value}>
                  <Text variant="number" tone={found === 'mid' ? 'ink' : 'accentText'}>
                    {unit === 'length' && mine ? length(mine[trait]) : share(ratio)}
                  </Text>
                  <Text variant="caption" tone="ink2">
                    {t('morpho.photo.mean', { value: unit === 'length' && usual ? length(usual[trait]) : share(mean) })}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {figure && picture ? (
        <View style={styles.detail}>
          <Button variant="secondary" label={t('morpho.points.open')} onPress={() => setMoving(true)} />
          {moving ? (
            <PointsEditor
              figure={figure}
              picture={picture}
              onClose={() => setMoving(false)}
              onSave={(next) => {
                onFigure(next);
                setMoving(false);
              }}
            />
          ) : null}
        </View>
      ) : null}

      <View style={styles.detail} accessibilityLiveRegion="polite">
        <Text variant="heading">{t('morpho.profile.gauge', { name: name(selected), value: lower(level(selected)) })}</Text>
        {mine && usual ? (
          <Text>{t('morpho.photo.length', { value: length(mine[selected]), mean: length(usual[selected]) })}</Text>
        ) : null}
        <Text>
          {t(`morpho.traits.${selected}.measure`, { value: percent(reading.ratio) })}{' '}
          {t('morpho.photo.average', { mean: percent(reading.mean) })}
        </Text>
        <Text>{t(`morpho.traits.${selected}.meaning.${reading.level}`)}</Text>
        {reading.unsure ? <Text tone="ink2">{t('morpho.profile.unsureHint')}</Text> : null}
        {answer && answer !== reading.level ? (
          <Text tone="ink2">{t('morpho.photo.corrected', { level: lower(level(selected, answer)) })}</Text>
        ) : null}
      </View>

      <Text variant="caption" tone="ink2">
        {t('morpho.photo.how')} {picture ? t('morpho.photo.temporary') : ''}
      </Text>
    </>
  );
}

type Bone = [Spot, Spot];
const between = (a: Spot, b: Spot): Spot => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Les traits exacts qui servent au calcul de chaque mesure. */
function bonesOf({ left, right }: Figure): Record<PhotoTrait, Bone[]> {
  const sides = [left, right];
  const forearms = sides.map((s): Bone => [s.elbow, s.wrist]);
  return {
    clavicles: [[left.shoulder, right.shoulder]],
    torso: [[between(left.shoulder, right.shoulder), between(left.hip, right.hip)]],
    arms: [...sides.map((s): Bone => [s.shoulder, s.elbow]), ...forearms],
    forearms,
    femurs: sides.map((s): Bone => [s.hip, s.knee]),
    tibias: sides.map((s): Bone => [s.knee, s.ankle]),
  };
}

function Points({ figure, picture, selected, label }: { figure: Figure; picture: string | null; selected: PhotoTrait; label: string }) {
  const theme = useTheme();
  const { width, height, nose, left, right } = figure;
  const bones = bonesOf(figure);
  const rest: Bone[] = [
    ...bones.clavicles, ...bones.arms, ...bones.femurs, ...bones.tibias,
    [left.hip, right.hip], [left.shoulder, left.hip], [right.shoulder, right.hip],
  ];
  const draw = ([a, b]: Bone, i: number, color: string, thick: number) => (
    <Line key={`${color}${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={thick} strokeLinecap="round" />
  );
  const neck = between(left.shoulder, right.shoulder)[1] - nose[1];
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.picture, { aspectRatio: width / height, backgroundColor: theme.surface }]}>
      {picture ? (
        <>
          <Image source={{ uri: picture }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View style={[StyleSheet.absoluteFill, styles.shade]} />
        </>
      ) : null}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        {picture ? null : <Circle cx={nose[0]} cy={nose[1]} r={neck * 0.55} fill="none" stroke={theme.ink2} strokeWidth={6} />}
        {rest.map((bone, i) => draw(bone, i, picture ? Colors.ink : theme.ink2, 5))}
        {bones[selected].map((bone, i) => draw(bone, i, picture ? Colors.primary : theme.accent, 14))}
        {[left, right].flatMap((s, k) =>
          JOINTS.map((j) => <Circle key={`${k}${j}`} cx={s[j][0]} cy={s[j][1]} r={11} fill={picture ? Colors.ink : theme.ink} stroke={picture ? Colors.bg : theme.bg} strokeWidth={4} />),
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', gap: 12 },
  left: { flex: 1.15 },
  right: { flex: 1, gap: 6 },
  picture: { width: '100%', borderRadius: Radius.lg, overflow: 'hidden' },
  // les points restent lisibles sur un fond clair
  shade: { backgroundColor: 'rgba(0,0,0,0.35)' },
  measure: { flexGrow: 1, minHeight: TouchTarget, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: Radius.md, borderWidth: 2 },
  value: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 },
  detail: { gap: Spacing.two },
});
