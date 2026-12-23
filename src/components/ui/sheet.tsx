import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useEffect, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Spring, useLingering } from '@/components/ui/motion';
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

const CLOSE = 200;

/** Panneau qui monte du bas de l'écran. Se ferme en touchant à côté ou en le tirant vers le bas. */
export function Sheet({ visible, onClose, title, onBack, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const mounted = useLingering(visible, CLOSE + 20);
  /** 0 : fermé, 1 : ouvert */
  const open = useSharedValue(0);
  const pulled = useSharedValue(0);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      pulled.set(0);
      open.set(withSpring(1, Spring.soft));
    } else open.set(withTiming(0, { duration: CLOSE, easing: Easing.in(Easing.quad) }));
  }, [visible, mounted, open, pulled]);

  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, open.get())) }));
  // ressort : le panneau peut dépasser un peu vers le haut, son fond est prolongé dessous
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - open.get()) * height * 0.7 + pulled.get() }] }));

  const pull = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => pulled.set(Math.max(0, e.translationY)))
    .onEnd((e) => {
      if (e.translationY > 90 || e.velocityY > 700) runOnJS(onClose)();
      else pulled.set(withSpring(0, Spring.soft));
    });

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, shade]}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} />
        </Animated.View>
        <Animated.View
          style={[styles.panel, { backgroundColor: theme.surface, paddingBottom: insets.bottom + Spacing.three }, slide]}
          accessibilityViewIsModal>
          <View style={[styles.under, { backgroundColor: theme.surface }]} />
          <Kept visible={visible}>
            <GestureDetector gesture={pull}>
              <View>
                <View style={[styles.grip, { backgroundColor: theme.ghost }]} />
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
              </View>
            </GestureDetector>
            <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          </Kept>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** Pendant la fermeture, le panneau garde ce qu'il montrait au lieu de se vider. */
const Kept = memo(
  function Kept({ children }: { visible: boolean; children: ReactNode }) {
    return children;
  },
  (_before, after) => !after.visible,
);

type ActionProps = {
  label: string;
  /** explication sous le libellé */
  hint?: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  /** dessin à gauche, à la place de l'icône */
  figure?: ReactNode;
  danger?: boolean;
  selected?: boolean;
  disabled?: boolean;
};

export function SheetAction({ label, hint, onPress, icon, figure, danger, selected, disabled }: ActionProps) {
  const theme = useTheme();
  const color = danger ? theme.danger : theme.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      aria-selected={selected}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: theme.surface2 }, disabled && styles.disabled]}>
      {figure}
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
  fill: { flex: 1 },
  // prolonge le panneau sous l'écran quand le ressort le fait monter un peu trop
  under: { position: 'absolute', left: 0, right: 0, top: '100%', height: 80 },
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
