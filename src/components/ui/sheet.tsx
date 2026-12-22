import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { MaxContentWidth, PagePadding, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** panneau à plusieurs étapes : flèche pour revenir à la précédente */
  onBack?: () => void;
  children: ReactNode;
};

/** Panneau qui monte du bas de l'écran. Marche aussi sur le web (contrairement à Alert). */
export function Sheet({ visible, onClose, title, onBack, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} />
        <View
          style={[styles.panel, { backgroundColor: theme.surface, paddingBottom: insets.bottom + Spacing.three }]}
          accessibilityViewIsModal>
          <View style={[styles.grip, { backgroundColor: theme.line }]} />
          {title ? (
            <View style={styles.head}>
              {onBack ? (
                <Pressable
                  onPress={onBack}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.back')}
                  style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}>
                  <Ionicons name="chevron-back" size={24} color={theme.ink} />
                </Pressable>
              ) : null}
              <Text variant="heading" style={styles.title} accessibilityRole="header">
                {title}
              </Text>
            </View>
          ) : null}
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

type ActionProps = {
  label: string;
  /** explication sous le libellé */
  hint?: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  danger?: boolean;
  selected?: boolean;
  disabled?: boolean;
};

export function SheetAction({ label, hint, onPress, icon, danger, selected, disabled }: ActionProps) {
  const theme = useTheme();
  const color = danger ? theme.danger : theme.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      aria-selected={selected}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: theme.surface2 }, disabled && styles.disabled]}>
      {icon ? <Ionicons name={icon} size={22} color={color} /> : null}
      <View style={[styles.actionLabel, hint ? styles.actionHint : null]}>
        <Text variant="bodyStrong" style={{ color }}>
          {label}
        </Text>
        {hint ? (
          <Text variant="caption" tone="ink2">
            {hint}
          </Text>
        ) : null}
      </View>
      {selected ? <Ionicons name="checkmark" size={22} color={theme.accentText} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)' },
  panel: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingTop: Spacing.two,
    maxHeight: '85%',
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  grip: { width: 36, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: PagePadding, minHeight: TouchTarget },
  back: { width: 36, minHeight: TouchTarget, justifyContent: 'center', marginLeft: -6 },
  title: { flex: 1, paddingVertical: Spacing.two },
  action: {
    minHeight: TouchTarget + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: PagePadding,
  },
  disabled: { opacity: 0.5 },
  actionLabel: { flex: 1 },
  actionHint: { paddingVertical: 8, gap: 2 },
});
