import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { MuscleFigure } from '@/components/exercise/muscle-figure';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { Fonts, GymColors as C, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { LibraryExercise } from '@/lib/exercises';
import { zoneSets, type Load } from '@/lib/muscle-load';
import { formatNumber } from '@/lib/workout-math';
import type { Zone } from '@/lib/zones';

/** Muscles opposés, un de chaque côté de la balance. */
const PAIRS = [
  { key: 'torso', left: 'chest', right: 'back' },
  { key: 'shoulders', left: 'front_shoulder', right: 'rear_shoulder' },
  { key: 'arms', left: 'biceps', right: 'triceps' },
  { key: 'thighs', left: 'quadriceps', right: 'hamstrings' },
] as const satisfies readonly { key: string; left: Zone; right: Zone }[];
type Key = (typeof PAIRS)[number]['key'];

/** inclinaison la plus forte, en degrés */
const MAX_TILT = 15;
/** en dessous de cet écart, on dit que c'est équilibré */
const EVEN = 0.12;
const HEIGHT = 268;
/** hauteur du pivot */
const TOP = 34;
const PAN = 128;
const ROPE = 74;

/** Une balance : le muscle qui a fait le plus de séries fait pencher son plateau. */
export function BalanceScale({ loads, library, lang }: { loads: Load[]; library: LibraryExercise[]; lang: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const sides = useMemo(() => {
    const sets = zoneSets(loads, library);
    return PAIRS.map((p) => {
      const left = sets.get(p.left) ?? 0;
      const right = sets.get(p.right) ?? 0;
      return { ...p, a: left, b: right, lean: left + right ? (right - left) / (left + right) : 0 };
    });
  }, [loads, library]);
  // on ouvre sur ce qui penche le plus
  const [chosen, setChosen] = useState<Key | null>(null);
  const pair = sides.find((s) => s.key === chosen) ?? [...sides].sort((x, y) => Math.abs(y.lean) - Math.abs(x.lean))[0];

  // un petit écart se voit déjà, un gros ne renverse pas la balance
  const tilt = Math.sign(pair.lean) * MAX_TILT * Math.min(1, Math.abs(pair.lean) * 1.6);
  const angle = useSharedValue(0);
  useEffect(() => {
    angle.set(withSpring(tilt, { damping: 7, stiffness: 46, mass: 1 }));
  }, [tilt, angle]);
  const arm = Math.max(0, Math.min(width / 2 - PAN / 2, 150));
  const beam = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  const left = useAnimatedStyle(() => {
    const r = (angle.get() * Math.PI) / 180;
    return { transform: [{ translateX: arm * (1 - Math.cos(r)) }, { translateY: -arm * Math.sin(r) }] };
  });
  const right = useAnimatedStyle(() => {
    const r = (angle.get() * Math.PI) / 180;
    return { transform: [{ translateX: -arm * (1 - Math.cos(r)) }, { translateY: arm * Math.sin(r) }] };
  });

  const name = (z: Zone) => t(`coach.zones.${z}`);
  const sets = (n: number) => t('progress.body.sets', { count: Math.max(1, Math.round(n)), n: formatNumber(n, lang, 1) });
  const verdict =
    pair.a + pair.b === 0
      ? t('progress.balance.none')
      : Math.abs(pair.lean) < EVEN
        ? t('progress.balance.even')
        : t('progress.balance.heavier', { muscle: name(pair.lean > 0 ? pair.right : pair.left).toLowerCase() });
  const middle = width / 2;

  return (
    <View style={styles.box}>
      <Segmented items={PAIRS.map((p) => ({ key: p.key, label: t(`progress.balance.${p.key}`) }))} value={pair.key} onChange={setChosen} />
      <View
        style={styles.stage}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityLabel={`${name(pair.left)} ${sets(pair.a)}, ${name(pair.right)} ${sets(pair.b)}. ${verdict}`}>
        {width ? (
          <>
            {/* pied */}
            <Svg width={120} height={HEIGHT} style={[styles.abs, { left: middle - 60 }]}>
              <Path d={`M56 ${TOP}H64L67 ${HEIGHT - 16}H53Z`} fill={C.steel} />
              <Path d={`M60 ${TOP}H64L67 ${HEIGHT - 16}H60Z`} fill={C.iron} opacity={0.35} />
              <Rect x={14} y={HEIGHT - 18} width={92} height={14} rx={7} fill={C.iron} />
            </Svg>
            {/* plateaux, accrochés aux bouts du fléau */}
            <Pan zone={pair.left} name={name(pair.left)} detail={sets(pair.a)} style={[{ left: middle - arm - PAN / 2 }, left]} />
            <Pan zone={pair.right} name={name(pair.right)} detail={sets(pair.b)} style={[{ left: middle + arm - PAN / 2 }, right]} />
            <Animated.View style={[styles.abs, styles.beam, { left: middle - arm - 8, width: arm * 2 + 16 }, beam]}>
              <View style={[styles.bar, { backgroundColor: C.steelLight }]} />
              <View style={[styles.hook, { left: 2, backgroundColor: C.steel }]} />
              <View style={[styles.hook, { right: 2, backgroundColor: C.steel }]} />
            </Animated.View>
            <Svg width={36} height={36} style={[styles.abs, { left: middle - 18, top: TOP - 18 }]}>
              <Circle cx={18} cy={18} r={16} fill={C.iron} />
              <Circle cx={18} cy={18} r={8} fill={theme.primary} />
            </Svg>
          </>
        ) : null}
      </View>
      <Text variant="bodyStrong" style={styles.center} accessibilityLiveRegion="polite">
        {verdict}
      </Text>
    </View>
  );
}

function Pan({ zone, name, detail, style }: { zone: Zone; name: string; detail: string; style: React.ComponentProps<typeof Animated.View>['style'] }) {
  const theme = useTheme();
  return (
    <Animated.View style={[styles.abs, styles.pan, style]}>
      <Svg width={PAN} height={ROPE + 74} style={styles.abs}>
        <Path d={`M${PAN / 2} 0L8 ${ROPE + 56}M${PAN / 2} 0L${PAN - 8} ${ROPE + 56}`} fill="none" stroke={C.steel} strokeWidth={2} />
        <Path d={`M2 ${ROPE + 56}H${PAN - 2}C${PAN - 10} ${ROPE + 74} ${PAN - 34} ${ROPE + 74} ${PAN / 2} ${ROPE + 74}C34 ${ROPE + 74} 10 ${ROPE + 74} 2 ${ROPE + 56}Z`} fill={C.steelLight} />
      </Svg>
      <View style={styles.load}>
        <View style={[styles.weight, { backgroundColor: theme.surface2 }]}>
          <MuscleFigure muscle={zone} size={50} />
        </View>
      </View>
      <View style={styles.text}>
        <Text variant="label" numberOfLines={2} style={[styles.center, styles.name]}>
          {name}
        </Text>
        <Text variant="caption" tone="ink2" numberOfLines={1}>
          {detail}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  stage: { height: HEIGHT, overflow: 'hidden' },
  abs: { position: 'absolute' },
  beam: { top: TOP - 5, height: 10, justifyContent: 'center' },
  bar: { height: 8, borderRadius: 4 },
  hook: { position: 'absolute', width: 12, height: 12, borderRadius: 6 },
  pan: { top: TOP, width: PAN, alignItems: 'center' },
  load: { height: ROPE + 56, justifyContent: 'flex-end' },
  weight: { width: 66, height: 62, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { marginTop: 24, alignItems: 'center' },
  name: { fontFamily: Fonts.semibold },
  center: { textAlign: 'center' },
});
