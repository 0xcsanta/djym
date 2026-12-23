/**
 * Les mouvements de l'app, au même endroit pour que tout bouge pareil. Un mouvement répond à un geste ou montre
 * ce qui vient de changer. Tout s'arrête si « Réduire les animations » est activé sur le téléphone.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

export const Spring = {
  /** boutons, coches : vif, presque sans rebond */
  snappy: { damping: 22, stiffness: 420, mass: 0.7 },
  /** panneaux et disques */
  soft: { damping: 26, stiffness: 260, mass: 0.9 },
  /** ce qu'on fête */
  pop: { damping: 11, stiffness: 340, mass: 0.7 },
} as const;
export const EaseOut = Easing.out(Easing.cubic);

type PressScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** taille quand le doigt est posé */
  to?: number;
  children: ReactNode;
};

/** Zone à toucher qui s'enfonce légèrement sous le doigt. */
export function PressScale({ style, to = 0.965, children, onPressIn, onPressOut, ...rest }: PressScaleProps) {
  const down = useSharedValue(1);
  const scale = useAnimatedStyle(() => ({ transform: [{ scale: down.get() }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e: GestureResponderEvent) => {
        down.set(withTiming(to, { duration: 90 }));
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        down.set(withSpring(1, Spring.snappy));
        onPressOut?.(e);
      }}
      style={[style, scale]}>
      {children}
    </AnimatedPressable>
  );
}
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type EnterProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** d'où ça vient, en points */
  x?: number;
  y?: number;
  scale?: number;
  delay?: number;
  duration?: number;
};

/** Apparition : le contenu glisse à sa place. À réserver à ce qui vient d'arriver à l'écran. */
export function Enter({ children, style, x = 0, y = 0, scale = 1, delay = 0, duration = 240 }: EnterProps) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(withDelay(delay, withTiming(1, { duration, easing: EaseOut })));
  }, [k, delay, duration]);
  const moved = useAnimatedStyle(() => {
    const v = k.get();
    // une fois en place, plus de transformation : les éléments collés en haut ou en bas se comportent normalement
    if (v >= 1) return { opacity: 1, transform: [] };
    return { opacity: v, transform: [{ translateX: x * (1 - v) }, { translateY: y * (1 - v) }, { scale: scale + (1 - scale) * v }] };
  });
  return <Animated.View style={[style, moved]}>{children}</Animated.View>;
}

/** Barre qui grandit jusqu'à sa valeur (0 à 1), en hauteur ou en largeur, et qui suit quand la valeur change. */
export function Grow({
  value,
  axis,
  delay = 0,
  min = 0,
  style,
  children,
}: {
  value: number;
  axis: 'height' | 'width';
  delay?: number;
  /** taille minimale en points */
  min?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(withDelay(delay, withTiming(Math.min(1, Math.max(0, value)), { duration: 420, easing: EaseOut })));
  }, [k, value, delay]);
  const size = useAnimatedStyle(() =>
    axis === 'height' ? { height: `${k.get() * 100}%`, minHeight: min } : { width: `${k.get() * 100}%`, minWidth: min },
  );
  return <Animated.View style={[style, size]}>{children}</Animated.View>;
}

/** Petit rebond quand `on` devient vrai (coche validée, onglet ouvert). Rien au premier affichage. */
export function Pop({ on, children, from = 0.5 }: { on: boolean; children: ReactNode; from?: number }) {
  const k = useSharedValue(1);
  const before = useRef(on);
  useEffect(() => {
    if (on && !before.current) {
      k.set(from);
      k.set(withSpring(1, Spring.pop));
    }
    before.current = on;
  }, [on, k, from]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: k.get() }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Nombre qui défile jusqu'à sa nouvelle valeur. */
export function useCountUp(value: number, duration = 500): number {
  const calm = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (calm || from.current === value) {
      from.current = value;
      return;
    }
    const start = from.current;
    let began = 0;
    let id = requestAnimationFrame(function step(now) {
      began ||= now;
      const k = Math.min(1, (now - began) / duration);
      const v = start + (value - start) * (1 - (1 - k) ** 3);
      from.current = v;
      setShown(k < 1 ? v : value);
      if (k < 1) id = requestAnimationFrame(step);
      else from.current = value;
    });
    return () => cancelAnimationFrame(id);
  }, [value, duration, calm]);
  return calm ? value : shown;
}

/** Garde le dernier contenu affiché pendant qu'un panneau se ferme. */
export function useLingering(visible: boolean, ms: number): boolean {
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  useEffect(() => {
    if (visible || !mounted) return;
    const id = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(id);
  }, [visible, mounted, ms]);
  return mounted;
}

