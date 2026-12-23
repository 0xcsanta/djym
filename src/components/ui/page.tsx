import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode, Ref } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Enter, PressScale } from '@/components/ui/motion';
import { Screen } from '@/components/ui/surface';
import { useTabBarSpace } from '@/components/ui/tab-bar-space';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, PagePadding, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title?: string;
  /** page ouverte par-dessus : flèche de retour. Absent sur les onglets. */
  onBack?: () => void;
  /** bouton(s) en haut à droite */
  right?: ReactNode;
  /** action principale, toujours visible en bas */
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scrollRef?: Ref<ScrollViewInstance>;
  children: ReactNode;
};

/** Page type : même en-tête, mêmes marges et même titre partout. */
export function Page({ title, onBack, right, footer, refreshing, onRefresh, scrollRef, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const heading = title ? (
    <Text variant="display" accessibilityRole="header" style={styles.flex}>
      {title}
    </Text>
  ) : null;
  const page = (
    <Screen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {onBack ? <PageBar onBack={onBack} right={right} /> : null}
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.column,
            styles.content,
            {
              paddingTop: onBack ? 0 : insets.top + Spacing.two,
              paddingBottom: onBack || footer ? Spacing.five + (footer ? 0 : insets.bottom) : tabSpace,
            },
          ]}
          refreshControl={
            onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={theme.ink2} /> : undefined
          }>
          {onBack ? (
            heading
          ) : heading || right ? (
            <View style={styles.head}>
              {heading ?? <View style={styles.flex} />}
              {right}
            </View>
          ) : null}
          {children}
        </ScrollView>
        {footer ? (
          <View style={[styles.footer, { borderTopColor: theme.line, paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
            <View style={[styles.column, styles.footerInner]}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
  // sur le web, le navigateur n'anime pas l'ouverture d'une page : elle glisse depuis la droite
  return onBack && Platform.OS === 'web' ? (
    <Enter x={28} style={styles.flex}>
      {page}
    </Enter>
  ) : (
    page
  );
}

/** Barre du haut d'une page ouverte par-dessus : retour à gauche, action à droite. */
export function PageBar({ onBack, right }: { onBack: () => void; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.column, styles.bar, { paddingTop: insets.top + Spacing.one }]}>
      <BackButton onPress={onBack} />
      {right}
    </View>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return <IconButton icon="chevron-back" label={t('common.back')} onPress={onPress} />;
}

/** Bouton icône sans fond : zone tactile complète, dessin discret. */
export function IconButton({
  icon,
  label,
  onPress,
  size = 26,
  disabled,
  tone = 'ink',
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  size?: number;
  disabled?: boolean;
  tone?: 'ink' | 'ink2' | 'accentText';
}) {
  const theme = useTheme();
  return (
    <PressScale
      to={0.86}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.icon, { opacity: disabled ? 0.25 : 1 }]}>
      <Ionicons name={icon} size={size} color={theme[tone]} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.two,
    minHeight: TouchTarget,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: TouchTarget },
  content: { gap: Spacing.three, paddingHorizontal: PagePadding },
  footer: { borderTopWidth: 1, paddingTop: 12 },
  footerInner: { gap: Spacing.two, paddingHorizontal: PagePadding },
  icon: { width: TouchTarget, height: TouchTarget, alignItems: 'center', justifyContent: 'center' },
});
