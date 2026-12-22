import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Fonts, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type RowProps = {
  label: string;
  /** à droite, en gris : l'état actuel (« 78,4 kg », « Prêt ») */
  value?: string;
  valueTone?: ThemeColor;
  /** seulement si le libellé ne suffit pas */
  hint?: string;
  tone?: ThemeColor;
  /** à gauche du libellé (étoile, vignette) */
  leading?: ReactNode;
  /** à droite, à la place du chevron (interrupteur, coche, bouton) */
  trailing?: ReactNode;
  onPress?: () => void;
  busy?: boolean;
  role?: 'button' | 'link' | 'switch' | 'checkbox' | 'radio';
  checked?: boolean;
  /** ligne qui se déplie */
  expanded?: boolean;
};

/** Une ligne : un libellé, un état, et où ça mène. La brique de base de tous les écrans. */
export function Row({
  label,
  value,
  valueTone = 'ink2',
  hint,
  tone = 'ink',
  leading,
  trailing,
  onPress,
  busy,
  role = 'button',
  checked,
  expanded,
}: RowProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress || busy}
      accessibilityRole={onPress ? role : undefined}
      aria-checked={checked}
      aria-expanded={expanded}
      aria-busy={busy}
      style={({ pressed }) => [styles.row, { borderTopColor: theme.line, opacity: pressed || busy ? 0.6 : 1 }]}>
      {leading}
      <View style={styles.main}>
        <Text variant="bodyStrong" tone={tone}>
          {label}
        </Text>
        {hint ? (
          <Text variant="caption" tone="ink2">
            {hint}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="label" tone={valueTone} numberOfLines={2} style={[styles.value, valueTone !== 'ink2' && styles.strong]}>
          {value}
        </Text>
      ) : null}
      {busy ? (
        <ActivityIndicator color={theme.ink2} />
      ) : trailing !== undefined ? (
        trailing
      ) : onPress ? (
        <Ionicons name="chevron-forward" size={18} color={theme.ink2} style={styles.chevron} />
      ) : null}
    </Pressable>
  );
}

/** Groupe de lignes, avec un titre si le groupe en a besoin. */
export function Rows({ title, children }: { title?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      {title ? (
        <Text variant="label" tone="ink2" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      ) : null}
      <View style={[styles.rows, { borderBottomColor: theme.line }]}>{children}</View>
    </View>
  );
}

/** Interrupteur dessiné : même apparence sur iPhone, Android et le web. À placer dans une Row role="switch". */
export function Switch({ on }: { on: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.switch, { backgroundColor: on ? theme.primary : theme.surface2 }]}>
      <View style={[styles.knob, { backgroundColor: on ? theme.onPrimary : theme.ink2, transform: [{ translateX: on ? 20 : 0 }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: Spacing.two },
  title: { paddingBottom: Spacing.two },
  rows: { borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingVertical: 8, borderTopWidth: 1 },
  main: { flex: 1, gap: 1 },
  value: { flexShrink: 1, maxWidth: '55%', textAlign: 'right' },
  strong: { fontFamily: Fonts.semibold },
  chevron: { opacity: 0.7, marginRight: -4 },
  switch: { width: 48, height: 28, borderRadius: 14, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11 },
});
