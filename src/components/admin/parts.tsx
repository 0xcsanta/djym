import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Bloc du tableau de bord : titre à gauche, réglage ou lien à droite. */
export function Panel({ title, hint, right, style, children }: { title: string; hint?: string; right?: ReactNode; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: theme.bg, borderColor: theme.line }, style]}>
      <View style={styles.panelHead}>
        <View style={styles.panelTitle}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {hint ? (
            <Text variant="caption" tone="ink2">
              {hint}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Choix en pastilles, l'actif est plein. */
export function Pills<K extends string>({ items, value, onChange, label }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void; label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {items.map((item) => {
        const on = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="radio"
            aria-checked={on}
            style={({ hovered }) => [
              styles.pill,
              { borderColor: on ? theme.ink : theme.line, backgroundColor: on ? theme.ink : hovered ? theme.surface : theme.bg },
            ]}>
            <Text variant="caption" tone={on ? 'bg' : 'ink'} style={styles.medium}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={12}>
      <Text variant="caption" style={[styles.medium, styles.link]}>
        {label}
      </Text>
    </Pressable>
  );
}

type Stat = { icon: IconName; label: string; value: string; delta?: number; before?: number; note: string };

/** Un chiffre et son écart avec la période d'avant. */
export function StatCard({ icon, label, value, delta, before = 0, note, basis }: Stat & { basis: `${number}%` }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const up = !!delta && delta > 0;
  // un pourcentage ne veut rien dire sur de petits nombres : en dessous de 20, on donne l'écart lui-même
  const change =
    delta === undefined
      ? null
      : delta === 0
        ? t('admin.same')
        : new Intl.NumberFormat(i18n.language, { signDisplay: 'always', maximumFractionDigits: 1, style: before >= 20 ? 'percent' : 'decimal' }).format(
            before >= 20 ? delta / before : delta,
          );
  return (
    <View style={[styles.card, { flexBasis: basis, backgroundColor: theme.bg, borderColor: theme.line }]}>
      <View style={styles.cardHead}>
        <Ionicons name={icon} size={18} color={theme.ink} />
        <Text variant="label" style={styles.shrink}>
          {label}
        </Text>
      </View>
      <Text style={styles.value}>{value}</Text>
      <View style={styles.delta}>
        {delta ? <Ionicons name={up ? 'arrow-up' : 'arrow-down'} size={13} color={up ? theme.okText : theme.danger} /> : null}
        {change ? (
          <Text variant="caption" tone={delta ? (up ? 'okText' : 'danger') : 'ink'} style={styles.medium}>
            {change}
          </Text>
        ) : null}
        <Text variant="caption" tone="ink2" style={styles.shrink}>
          {note}
        </Text>
      </View>
    </View>
  );
}

export type Bar = { key: string; label: string; value: number; text?: string; note?: string };

/** Barres couchées. inline : libellé court à gauche, sinon au-dessus de la barre. */
export function BarList({ bars, inline }: { bars: Bar[]; inline?: boolean }) {
  const { i18n } = useTranslation();
  const theme = useTheme();
  const most = Math.max(1, ...bars.map((b) => b.value));
  return (
    <View style={inline ? styles.barsInline : styles.bars}>
      {bars.map((b) => {
        const text = b.text ?? new Intl.NumberFormat(i18n.language).format(b.value);
        const track = (
          <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
            <View style={[styles.fill, { width: `${(b.value / most) * 100}%`, backgroundColor: theme.active }]} />
          </View>
        );
        return inline ? (
          <View key={b.key} style={styles.inline} accessible accessibilityLabel={`${b.label}, ${text}`}>
            <Text variant="caption" tone="ink2" style={styles.inlineLabel}>
              {b.label}
            </Text>
            {track}
            <Text variant="caption" style={[styles.medium, styles.inlineValue]}>
              {text}
            </Text>
          </View>
        ) : (
          <View key={b.key} style={styles.bar} accessible accessibilityLabel={`${b.label}, ${text}`}>
            <View style={styles.barHead}>
              <Text variant="label" style={styles.flex}>
                {b.label}
              </Text>
              <Text variant="label">{text}</Text>
            </View>
            {track}
            {b.note ? (
              <Text variant="caption" tone="ink2">
                {b.note}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  medium: { fontFamily: Fonts.medium },
  title: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23 },
  panel: { borderWidth: 1, borderRadius: Radius.lg, padding: 20, gap: 20 },
  panelHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  panelTitle: { gap: 2, flexShrink: 1 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, gap: 6 },
  pill: { height: 34, paddingHorizontal: 14, borderRadius: Radius.pill, borderWidth: 1, justifyContent: 'center' },
  link: { textDecorationLine: 'underline', lineHeight: 23 },
  card: { flexGrow: 1, flexShrink: 1, minWidth: 0, borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  value: { fontFamily: Fonts.medium, fontSize: 30, lineHeight: 36, letterSpacing: -0.5 },
  delta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 4 },
  bars: { gap: 18 },
  bar: { gap: 7 },
  barHead: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three },
  track: { flex: 1, minHeight: 6, maxHeight: 6, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: 6, borderRadius: Radius.pill },
  barsInline: { gap: 14 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  inlineLabel: { width: 34 },
  inlineValue: { minWidth: 24, textAlign: 'right' },
});
