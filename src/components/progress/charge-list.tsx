import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { MuscleFigure } from '@/components/exercise/muscle-figure';
import { Grow } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { charge, type Recovery } from '@/lib/muscle-load';

const CABLE = 4;
/** place à droite des batteries pour le câble */
const SIDE = 34;
const BATTERY = 26;

/** Muscles en charge : une batterie chacun, toutes branchées au même câble. */
export function ChargeList({ items, now, wait }: { items: Recovery[]; now: number; wait: (readyAt: number) => string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View>
      <View style={styles.head}>
        <Text variant="heading" style={styles.flex} accessibilityRole="header">
          {t('coach.recovery.title')}
        </Text>
        <View style={[styles.socket, { backgroundColor: theme.ok }]}>
          <Ionicons name="flash" size={17} color={Colors.ink} />
        </View>
      </View>
      <View>
        <Current axis="y" period={1600} style={[styles.trunk, { backgroundColor: theme.ghost }]} />
        {items.map((r) => {
          const level = charge(r, now);
          const percent = Math.floor(level * 100);
          const name = t(`coach.zones.${r.zone}`);
          return (
            <View key={r.zone} style={styles.row} accessible accessibilityLabel={`${name}, ${percent} %, ${wait(r.readyAt)}`}>
              <MuscleFigure muscle={r.zone} size={52} />
              <View style={styles.flex}>
                <View style={styles.names}>
                  <Text variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                    {name}
                  </Text>
                  <Text variant="label" tone="ink2">
                    {wait(r.readyAt)}
                  </Text>
                </View>
                <View style={styles.line}>
                  <Battery level={level} charging />
                  <Current axis="x" period={900} style={[styles.branch, { backgroundColor: theme.ghost }]} />
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Batterie : remplie selon le repos déjà pris. En charge, une lueur la traverse. */
export function Battery({ level, charging }: { level: number; charging?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.battery}>
      <View style={[styles.shell, { borderColor: theme.ghost, backgroundColor: theme.surface }]}>
        <Grow axis="width" value={level} min={8} style={[styles.level, { backgroundColor: theme.ok }]}>
          {charging ? <Current axis="x" period={1800} style={styles.glow} /> : null}
        </Grow>
      </View>
      <View style={[styles.nub, { backgroundColor: theme.ghost }]} />
    </View>
  );
}

/** Courant dans un câble : une lueur verte qui avance, de droite à gauche ou de haut en bas. */
function Current({ axis, period, style }: { axis: 'x' | 'y'; period: number; style: StyleProp<ViewStyle> }): ReactNode {
  const { okText } = useTheme();
  const [length, setLength] = useState(0);
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(0);
    k.set(withRepeat(withTiming(1, { duration: period, easing: Easing.linear }), -1));
  }, [k, period]);
  const spark = Math.min(70, Math.max(14, length * 0.4));
  const move = useAnimatedStyle(() => {
    const at = -spark + k.get() * (length + spark);
    return { transform: axis === 'x' ? [{ translateX: length - spark - at }] : [{ translateY: at }] };
  });
  return (
    <View style={[styles.cable, style]} onLayout={(e) => setLength(axis === 'x' ? e.nativeEvent.layout.width : e.nativeEvent.layout.height)}>
      {length ? (
        <Animated.View style={[styles.spark, axis === 'x' ? { width: spark, height: '100%' } : { height: spark, width: '100%' }, move]}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={`current-${axis}`} x1="0" y1={axis === 'x' ? '0' : '1'} x2={axis === 'x' ? '1' : '0'} y2="0">
                <Stop offset={0} stopColor={okText} stopOpacity={0} />
                <Stop offset={0.35} stopColor={okText} />
                <Stop offset={1} stopColor={okText} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#current-${axis})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center' },
  socket: { width: SIDE - 4, height: SIDE - 4, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  trunk: { position: 'absolute', top: 0, bottom: 24, right: (SIDE - 4 - CABLE) / 2, width: CABLE },
  cable: { overflow: 'hidden', borderRadius: CABLE / 2 },
  spark: { position: 'absolute', left: 0, top: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 74 },
  names: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, paddingRight: SIDE + 6, paddingBottom: 5 },
  line: { flexDirection: 'row', alignItems: 'center' },
  branch: { width: SIDE - 13, height: CABLE, marginRight: (SIDE - 4 - CABLE) / 2 },
  battery: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  shell: { flex: 1, height: BATTERY, borderRadius: 9, borderWidth: 2, padding: 3 },
  level: { height: '100%', borderRadius: 5, overflow: 'hidden' },
  glow: { ...StyleSheet.absoluteFill, opacity: 0.8 },
  nub: { width: 5, height: 11, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
});
