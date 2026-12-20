import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { MaxContentWidth, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title?: string;
  subtitle?: string;
  back?: boolean;
  header?: ReactNode;
  children: ReactNode;
};

/** Mise en page commune des écrans de connexion. */
export function AuthScreen({ title, subtitle, back, header, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.three, paddingBottom: insets.bottom + Spacing.four },
        ]}>
        {back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-in'))}
            style={styles.back}
            hitSlop={8}>
            <Ionicons name="chevron-back" size={26} color={theme.ink} />
          </Pressable>
        ) : null}
        {header}
        {title ? (
          <View style={styles.head}>
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? <Text tone="ink2">{subtitle}</Text> : null}
          </View>
        ) : null}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Divider({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.divider} accessibilityElementsHidden>
      <View style={[styles.line, { backgroundColor: theme.line }]} />
      <Text variant="caption" tone="ink2">
        {label}
      </Text>
      <View style={[styles.line, { backgroundColor: theme.line }]} />
    </View>
  );
}

export function FormError({ message }: { message: string | null }) {
  const theme = useTheme();
  if (!message) return null;
  return (
    <View style={[styles.error, { backgroundColor: theme.dangerSurface }]} accessibilityLiveRegion="assertive">
      <Text variant="label" tone="danger">
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    gap: Spacing.four,
    paddingHorizontal: Spacing.three + 4,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  back: { width: TouchTarget, height: TouchTarget, justifyContent: 'center', marginLeft: -8 },
  head: { gap: Spacing.two },
  divider: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  line: { flex: 1, height: StyleSheet.hairlineWidth * 2 },
  error: { borderRadius: 12, padding: 12 },
});
