import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import type { LegalDoc } from '@/constants/privacy';
import { Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';

/** Page de texte légal (confidentialité, mentions légales, CGU), accessible connecté ou non. */
export function LegalDocScreen({ docs, updatedAt }: { docs: Record<'fr' | 'en', LegalDoc>; updatedAt: string }) {
  const { i18n } = useTranslation();
  const back = useBack('/');
  const doc = docs[i18n.language.startsWith('fr') ? 'fr' : 'en'];
  const updated = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(updatedAt));

  return (
    <Page title={doc.title} onBack={back}>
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
    </Page>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two, marginTop: Spacing.two },
});
