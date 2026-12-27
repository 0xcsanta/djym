import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View, type GestureResponderEvent, type LayoutRectangle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { AlwaysDark } from '@/components/ui/always-dark';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { PagePadding, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { JOINTS, type Figure, type Joint, type Spot } from '@/lib/morpho-measure';

type Side = 'left' | 'right';
type Pick = { side: Side; joint: Joint };
type Props = { figure: Figure; picture: string; onClose: () => void; onSave: (figure: Figure) => void };

const SIDES: Side[] = ['left', 'right'];
const ALL: Pick[] = SIDES.flatMap((side) => JOINTS.map((joint) => ({ side, joint })));
const LOUPE = 132;
const ZOOM = 3;
/** la figure fait 1000 de haut pour environ 2 m : 2 unités, c'est à peu près 4 mm */
const NUDGE = 2;
const ARROWS = [
  ['arrow-back', 'left', -NUDGE, 0],
  ['arrow-up', 'up', 0, -NUDGE],
  ['arrow-down', 'down', 0, NUDGE],
  ['arrow-forward', 'right', NUDGE, 0],
] as const;

const spotOf = (f: Figure, { side, joint }: Pick) => f[side][joint];
const put = (f: Figure, { side, joint }: Pick, [x, y]: Spot): Figure => ({
  ...f,
  [side]: { ...f[side], [joint]: [Math.min(f.width, Math.max(0, x)), Math.min(f.height, Math.max(0, y))] },
});

/**
 * Déplacer les points posés par le détecteur. Le point suit le mouvement du doigt sans être dessous, et une loupe montre
 * l'endroit exact : on peut donc viser juste même avec un gros doigt.
 */
export function PointsEditor(props: Props) {
  return (
    <AlwaysDark>
      <Editor {...props} />
    </AlwaysDark>
  );
}

function Editor({ figure, picture, onClose, onSave }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(figure);
  const [picked, setPicked] = useState<Pick>({ side: 'left', joint: 'shoulder' });
  const [box, setBox] = useState<LayoutRectangle | null>(null);

  // l'image tient en entier dans la place disponible
  const k = box ? Math.min(box.width / figure.width, box.height / figure.height) : 0;
  const size = { width: figure.width * k, height: figure.height * k };

  /** point tenu : sa position et celle du doigt au départ */
  const drag = useRef<{ pick: Pick; from: Spot; x: number; y: number } | null>(null);
  const grab = ({ nativeEvent: e }: GestureResponderEvent) => {
    const gap = (p: Pick) => Math.hypot(spotOf(draft, p)[0] - e.locationX / k, spotOf(draft, p)[1] - e.locationY / k);
    const pick = ALL.reduce((best, p) => (gap(p) < gap(best) ? p : best));
    drag.current = { pick, from: spotOf(draft, pick), x: e.pageX, y: e.pageY };
    setPicked(pick);
  };
  const slide = ({ nativeEvent: e }: GestureResponderEvent) => {
    const d = drag.current;
    if (d) setDraft(put(draft, d.pick, [d.from[0] + (e.pageX - d.x) / k, d.from[1] + (e.pageY - d.y) / k]));
  };

  const spot = spotOf(draft, picked);
  const changed = ALL.some((p) => spotOf(draft, p).some((v, i) => v !== spotOf(figure, p)[i]));
  const name = t(`morpho.points.joints.${picked.joint}`);
  const lines: [Pick, Pick][] = SIDES.flatMap((side) =>
    (
      [
        ['shoulder', 'elbow'],
        ['elbow', 'wrist'],
        ['shoulder', 'hip'],
        ['hip', 'knee'],
        ['knee', 'ankle'],
      ] as [Joint, Joint][]
    ).map(([a, b]): [Pick, Pick] => [{ side, joint: a }, { side, joint: b }]),
  );
  lines.push([ALL[0], { side: 'right', joint: 'shoulder' }]);

  return (
    <Modal visible animationType="none" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.bg, paddingTop: insets.top + Spacing.two, paddingBottom: insets.bottom + Spacing.three }]}>
        <View style={styles.head}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} style={[styles.icon, { backgroundColor: theme.surface2 }]}>
            <Ionicons name="close" size={22} color={theme.ink} />
          </Pressable>
          <Text variant="heading" accessibilityRole="header" style={styles.flex}>
            {t('morpho.points.title')}
          </Text>
        </View>
        <Text tone="ink2">{t('morpho.points.hint')}</Text>

        <View style={styles.stage} onLayout={(e) => setBox(e.nativeEvent.layout)}>
          {k ? (
            <View style={[size, styles.picture]}>
              <Image source={{ uri: picture }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${figure.width} ${figure.height}`} pointerEvents="none">
                {lines.map(([a, b], i) => {
                  const [p, q] = [spotOf(draft, a), spotOf(draft, b)];
                  return <Line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={theme.ink} strokeOpacity={0.7} strokeWidth={3} />;
                })}
                {ALL.map((p) => {
                  const on = p.side === picked.side && p.joint === picked.joint;
                  const [x, y] = spotOf(draft, p);
                  return (
                    <Circle key={`${p.side}${p.joint}`} cx={x} cy={y} r={on ? 15 : 10} fill={on ? theme.primary : theme.ink} stroke={theme.bg} strokeWidth={4} />
                  );
                })}
              </Svg>
              <View
                testID="points"
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderTerminationRequest={() => false}
                onResponderGrant={grab}
                onResponderMove={slide}
                style={[StyleSheet.absoluteFill, styles.touch]}
              />
              <Loupe picture={picture} size={size} at={[spot[0] * k, spot[1] * k]} color={theme.primary} line={theme.ink} />
            </View>
          ) : null}
        </View>

        <View style={styles.tools}>
          <Text variant="bodyStrong" style={styles.flex} accessibilityLiveRegion="polite">
            {name}
          </Text>
          {ARROWS.map(([icon, way, dx, dy]) => (
            <Pressable
              key={way}
              onPress={() => setDraft(put(draft, picked, [spot[0] + dx, spot[1] + dy]))}
              accessibilityRole="button"
              accessibilityLabel={t(`morpho.points.move.${way}`, { name })}
              style={({ pressed }) => [styles.icon, { backgroundColor: theme.surface2, opacity: pressed ? 0.6 : 1 }]}>
              <Ionicons name={icon} size={20} color={theme.ink} />
            </Pressable>
          ))}
        </View>
        <Button label={t('morpho.points.save')} disabled={!changed} onPress={() => onSave(draft)} />
      </View>
    </Modal>
  );
}

/** Ce qu'il y a sous le point choisi, agrandi, dans le coin où il ne le cache pas. */
function Loupe({ picture, size, at: [x, y], color, line }: { picture: string; size: { width: number; height: number }; at: Spot; color: string; line: string }) {
  const side = x < size.width / 2 ? { right: 8 } : { left: 8 };
  return (
    <View pointerEvents="none" style={[styles.loupe, side, y < size.height / 2 ? { bottom: 8 } : { top: 8 }, { borderColor: line }]}>
      <Image
        source={{ uri: picture }}
        resizeMode="cover"
        style={{ position: 'absolute', width: size.width * ZOOM, height: size.height * ZOOM, left: LOUPE / 2 - 2 - x * ZOOM, top: LOUPE / 2 - 2 - y * ZOOM }}
      />
      <View style={[styles.cross, { width: 26, height: 2, backgroundColor: color }]} />
      <View style={[styles.cross, { width: 2, height: 26, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: PagePadding, gap: 12 },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: TouchTarget, height: TouchTarget, borderRadius: TouchTarget / 2, alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' },
  picture: { borderRadius: Radius.md, overflow: 'hidden' },
  // web : sans ça, le navigateur fait défiler la page ou sélectionne l'image pendant qu'on déplace un point
  touch: { touchAction: 'none', userSelect: 'none', cursor: 'pointer' } as ViewStyle,
  loupe: { position: 'absolute', width: LOUPE, height: LOUPE, borderRadius: LOUPE / 2, borderWidth: 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  cross: { position: 'absolute' },
  tools: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
