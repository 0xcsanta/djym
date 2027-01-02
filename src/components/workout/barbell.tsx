import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { WeightUnit } from '@/lib/units';
import type { PlateSize } from '@/lib/workout-math';

/**
 * Images calculées en 3D (tools/barbell/render.mjs), vues de trois quarts. `w` : largeur de l'image,
 * `t` : épaisseur du disque à l'écran. Toutes font HEIGHT de haut, l'axe de la barre au milieu.
 */
const FORESHORTEN = Math.cos((24 * Math.PI) / 180);
type Look = { on: number; off: number; w: number; t: number };
const LOOK: Record<WeightUnit, Partial<Record<PlateSize, Look>>> = {
  kg: {
    25: { on: require('@/assets/images/barbell/plate-25.webp'), off: require('@/assets/images/barbell/ghost-25.webp'), w: 66, t: 18 },
    20: { on: require('@/assets/images/barbell/plate-20.webp'), off: require('@/assets/images/barbell/ghost-20.webp'), w: 66, t: 16 },
    15: { on: require('@/assets/images/barbell/plate-15.webp'), off: require('@/assets/images/barbell/ghost-15.webp'), w: 60, t: 15 },
    10: { on: require('@/assets/images/barbell/plate-10.webp'), off: require('@/assets/images/barbell/ghost-10.webp'), w: 52, t: 13 },
    5: { on: require('@/assets/images/barbell/plate-5.webp'), off: require('@/assets/images/barbell/ghost-5.webp'), w: 40, t: 10 },
    2.5: { on: require('@/assets/images/barbell/plate-2_5.webp'), off: require('@/assets/images/barbell/ghost-2_5.webp'), w: 32, t: 8 },
    1.25: { on: require('@/assets/images/barbell/plate-1_25.webp'), off: require('@/assets/images/barbell/ghost-1_25.webp'), w: 28, t: 7 },
  },
  lb: {
    55: { on: require('@/assets/images/barbell/plate-lb-55.webp'), off: require('@/assets/images/barbell/ghost-lb-55.webp'), w: 66, t: 18 },
    45: { on: require('@/assets/images/barbell/plate-lb-45.webp'), off: require('@/assets/images/barbell/ghost-lb-45.webp'), w: 66, t: 16 },
    35: { on: require('@/assets/images/barbell/plate-lb-35.webp'), off: require('@/assets/images/barbell/ghost-lb-35.webp'), w: 60, t: 15 },
    25: { on: require('@/assets/images/barbell/plate-lb-25.webp'), off: require('@/assets/images/barbell/ghost-lb-25.webp'), w: 52, t: 13 },
    10: { on: require('@/assets/images/barbell/plate-lb-10.webp'), off: require('@/assets/images/barbell/ghost-lb-10.webp'), w: 40, t: 10 },
    5: { on: require('@/assets/images/barbell/plate-lb-5.webp'), off: require('@/assets/images/barbell/ghost-lb-5.webp'), w: 32, t: 8 },
    // le plus petit disque n'a pas de chiffre : même image que 1,25 kg
    2.5: { on: require('@/assets/images/barbell/plate-1_25.webp'), off: require('@/assets/images/barbell/ghost-1_25.webp'), w: 28, t: 7 },
  },
};
const BAR = require('@/assets/images/barbell/bar.webp');

const WIDTH = 344;
const HEIGHT = 128;
/** du milieu de la barre au premier disque, puis place pour les disques de chaque côté */
const START = 66;
const SLEEVE = 98;
/** d'où arrivent les disques, au-delà du bout de la barre */
const TRAVEL = 150;
const STAGGER = 70;
const LEAVE = 260;

type Props = {
  /** disques chargés d'un côté, de l'intérieur vers l'extérieur */
  plates: PlateSize[];
  /** disques à venir, éteints */
  ghosts?: PlateSize[];
  /** disques en kg ou en livres */
  unit: WeightUnit;
  /** 1 = pleine taille (Progrès) */
  scale?: number;
  label?: string;
};

type Slot = { key: string; look: Look; on: boolean; at: number; leaving: boolean };

/** Place de chaque disque sur le manchon. Une barre très chargée serre ses disques. */
function layout(plates: PlateSize[], ghosts: PlateSize[], unit: WeightUnit): Slot[] {
  const all = [...plates.map((size) => ({ size, on: true })), ...ghosts.map((size) => ({ size, on: false }))].flatMap((p) => {
    const look = LOOK[unit][p.size];
    return look ? [{ ...p, look }] : [];
  });
  const need = all.reduce((sum, p) => sum + p.look.t * FORESHORTEN + 1, 0);
  const squeeze = need > SLEEVE ? SLEEVE / need : 1;
  const seen = new Map<PlateSize, number>();
  let offset = START;
  return all.map(({ size, look, on }) => {
    const t = look.t * FORESHORTEN;
    const rank = seen.get(size) ?? 0;
    seen.set(size, rank + 1);
    const at = offset + (t * squeeze) / 2;
    offset += (t + 1) * squeeze;
    return { key: `${size}${unit}-${rank}`, look, on, at, leaving: false };
  });
}

/**
 * La barre, chargée des deux côtés. C'est la signature de djym : dans Progrès, un disque par séance faite ;
 * pendant une série, les disques à mettre pour la charge notée. Un disque ajouté arrive en glissant sur la barre,
 * un disque enlevé repart par le bout.
 */
export function Barbell({ plates, ghosts = [], unit, scale = 1, label }: Props) {
  const { width } = useWindowDimensions();
  const k = scale * Math.min(1, width / 372); // petit écran : la barre entière reste visible
  const slots = layout(plates, ghosts, unit);
  const wanted = slots.map((s) => `${s.key}${s.on ? '+' : ''}`).join();

  // les disques enlevés restent le temps de sortir de la barre
  const [shown, setShown] = useState<{ wanted: string; slots: Slot[]; first: boolean }>({ wanted, slots, first: true });
  if (shown.wanted !== wanted) {
    const kept = new Set(slots.map((s) => s.key));
    const gone = shown.slots.filter((s) => !kept.has(s.key)).map((s) => ({ ...s, leaving: true }));
    setShown({ wanted, slots: [...slots, ...gone].sort((a, b) => a.at - b.at), first: false });
  }
  const leaving = shown.slots.some((s) => s.leaving);
  useEffect(() => {
    if (!leaving) return;
    const id = setTimeout(() => setShown((s) => ({ ...s, slots: s.slots.filter((x) => !x.leaving) })), LEAVE + 60);
    return () => clearTimeout(id);
  }, [leaving, wanted]);

  // la barre accuse le coup quand on la charge
  const dip = useSharedValue(0);
  const count = slots.length;
  const before = useRef(count);
  useEffect(() => {
    if (count === before.current) return;
    before.current = count;
    dip.set(
      withDelay(
        240,
        withSequence(withTiming(3, { duration: 70, reduceMotion: ReduceMotion.System }), withSpring(0, { damping: 7, stiffness: 260 })),
      ),
    );
  }, [count, dip]);
  const bounce = useAnimatedStyle(() => ({ transform: [{ translateY: dip.get() * k }] }));

  const outward = [...shown.slots].reverse();
  return (
    <View
      style={[styles.wrap, { height: HEIGHT * k }]}
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}>
      <Animated.View style={[{ width: WIDTH * k, height: HEIGHT * k }, bounce]}>
        <Image accessibilityLabel="" source={BAR} style={StyleSheet.absoluteFill} contentFit="fill" />
        {/* du plus loin au plus près : bout gauche vers le milieu, puis milieu vers le bout droit */}
        {outward.map((s) => (
          <Plate key={`l${s.key}`} slot={s} side={-1} k={k} delay={shown.first ? (count - 1 - outward.indexOf(s)) * STAGGER : 0} />
        ))}
        {shown.slots.map((s, i) => (
          <Plate key={`r${s.key}`} slot={s} side={1} k={k} delay={shown.first ? i * STAGGER : 0} />
        ))}
      </Animated.View>
    </View>
  );
}

/** Un disque, puis la partie de la barre qui en ressort : elle passe devant lui. */
function Plate({ slot, side, k, delay }: { slot: Slot; side: -1 | 1; k: number; delay: number }) {
  const { look } = slot;
  const x = useSharedValue(slot.at + TRAVEL);
  const seen = useSharedValue(0);
  const lit = useSharedValue(1);
  const { at, on, leaving } = slot;

  useEffect(() => {
    if (leaving) {
      x.set(withTiming(at + TRAVEL, { duration: LEAVE, easing: Easing.in(Easing.cubic) }));
      seen.set(withDelay(LEAVE - 110, withTiming(0, { duration: 110 })));
    } else {
      x.set(withDelay(delay, withSpring(at, { damping: 19, stiffness: 170, mass: 0.9 })));
      seen.set(withDelay(delay, withTiming(1, { duration: 120 })));
    }
  }, [at, leaving, delay, x, seen]);
  // il arrive en couleur ; s'il représente une séance pas encore faite, il s'éteint une fois posé
  useEffect(() => {
    lit.set(on ? withTiming(1, { duration: 320 }) : withDelay(delay + 520, withTiming(0, { duration: 420 })));
  }, [on, delay, lit]);

  const face = (look.t / 2) * FORESHORTEN;
  const w = look.w;
  const move = useAnimatedStyle(() => ({ opacity: seen.get(), transform: [{ translateX: (WIDTH / 2 + side * x.get() - w / 2) * k }] }));
  const color = useAnimatedStyle(() => ({ opacity: lit.get() }));
  // fenêtre posée sur le centre de la face, qui montre la barre à sa vraie place
  const clip = useAnimatedStyle(() => ({ transform: [{ translateX: Math.min(WIDTH, WIDTH / 2 + side * x.get() + face) * k }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.min(WIDTH, WIDTH / 2 + side * x.get() + face) * k }] }));
  const size = { width: w * k, height: HEIGHT * k };
  return (
    <>
      <Animated.View style={[styles.layer, size, move]}>
        <Image accessibilityLabel="" source={look.off} style={StyleSheet.absoluteFill} contentFit="fill" />
        <Animated.View style={[StyleSheet.absoluteFill, color]}>
          <Image accessibilityLabel="" source={look.on} style={StyleSheet.absoluteFill} contentFit="fill" />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.layer, styles.clip, { width: WIDTH * k, height: HEIGHT * k }, clip]}>
        <Animated.View style={[{ width: WIDTH * k, height: HEIGHT * k }, back]}>
          <Image accessibilityLabel="" source={BAR} style={StyleSheet.absoluteFill} contentFit="fill" />
        </Animated.View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  layer: { position: 'absolute', left: 0, top: 0 },
  clip: { overflow: 'hidden' },
});
