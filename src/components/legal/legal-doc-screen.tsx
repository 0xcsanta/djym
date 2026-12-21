import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { MaxContentWidth, Spacing, TouchTarget } from '@/constants/theme';
import type { LegalDoc } from '@/constants/privacy';
import { useTheme } from '@/hooks/use-theme';

/** Page de texte légal (confidentialité, mentions légales, CGU), accessible connecté ou non. */
export function LegalDocScreen({ docs, updatedAt }: { docs: Record<'fr' | 'en', LegalDoc>; updatedAt: string }) {
  const { i18n, t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const doc = docs[i18n.language.startsWith('fr') ? 'fr' : 'en'];
  const updated = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(updatedAt),
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two, backgroundColor: theme.surface, borderBottomColor: theme.line }]}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('body.back')}
            style={styles.headerBtn}>
            <Ionicons name="chevron-back" size={26} color={theme.accentText} />
          </Pressable>
          <Text variant="bodyStrong" style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">
            {doc.title}
          </Text>
          <View style={styles.headerBtn} />
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        <Text variant="caption" tone="ink2">
          {updated}
        </Text>
        <Text>{doc.intro}</Text>
        {doc.sections.map((s) => (
          <View key={s.title} style={styles.section}>
            <Text variant="heading" accessibilityRole="header">
              {s.title}
            </Text>
            {s.body.map((p, i) => (
              <Text key={i} tone="ink2">
                {p}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { borderBottomWidth: 1 },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget + 8,
    paddingHorizontal: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  headerBtn: { width: 56, minHeight: TouchTarget, justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three, gap: Spacing.three },
  section: { gap: Spacing.two, marginTop: Spacing.two },
});
