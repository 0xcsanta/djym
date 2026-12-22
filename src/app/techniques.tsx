import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { TechniqueGoals, TechniqueInfo } from '@/components/coach/technique-info';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pick } from '@/lib/programs';
import { TECHNIQUES } from '@/lib/techniques';

/** Les techniques avancées, expliquées simplement. */
export default function TechniquesScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const lang = i18n.language;
  const [open, setOpen] = useState<string | null>(null);
  return (
    <CoachScreen
      title={t('coach.techniques.title')}
      intro={t('coach.techniques.intro')}
      footer={<Button label={t('coach.techniques.build')} onPress={() => router.push('/custom-session')} />}>
      {TECHNIQUES.map((x) => (
        <GlassCard key={x.id} style={styles.card}>
          <Pressable
            onPress={() => setOpen(open === x.id ? null : x.id)}
            accessibilityRole="button"
            accessibilityState={{ expanded: open === x.id }}
            style={styles.head}>
            <Ionicons name={x.icon} size={22} color={theme.accentText} />
            <View style={styles.flex}>
              <Text variant="bodyStrong" style={{ fontFamily: Fonts.bold }}>
                {pick(x.name, lang)}
              </Text>
              {open === x.id ? null : (
                <View style={styles.closed}>
                  <Text variant="caption" tone="ink2">
                    {pick(x.what, lang)}
                  </Text>
                  <TechniqueGoals technique={x} />
                </View>
              )}
            </View>
            <Ionicons name={open === x.id ? 'chevron-up' : 'chevron-down'} size={20} color={theme.ink2} />
          </Pressable>
          {open === x.id ? <TechniqueInfo technique={x} /> : null}
        </GlassCard>
      ))}
    </CoachScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  closed: { gap: 8 },
  card: { gap: 14, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
});
