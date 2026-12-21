import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUserAccount } from '@/lib/account';
import { useSupplements, useUserSupplements } from '@/lib/supplements';

/** Accueil : compléments du jour à cocher (affiché seulement si l'utilisateur en suit). */
export function SupplementsCard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const { list, today } = useUserSupplements(userId);

  useEffect(() => {
    if (consented) void useSupplements.getState().load(userId);
  }, [consented, userId]);

  if (!consented || !list.length) return null;
  const done = list.filter((s) => today.includes(s.id)).length;

  return (
    <GlassCard style={styles.card}>
      <Pressable onPress={() => router.push('/supplements')} accessibilityRole="button" style={styles.head}>
        <Ionicons name="medkit-outline" size={20} color={theme.accentText} />
        <Text variant="heading" style={styles.flex}>
          {t('supplements.today')}
        </Text>
        <Text variant="label" tone={done === list.length ? 'okText' : 'accentText'} style={{ fontFamily: Fonts.bold }}>
          {t('supplements.progress', { done, total: list.length })}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
      </Pressable>
      <View style={styles.chips}>
        {list.map((s) => {
          const on = today.includes(s.id);
          const name = s.kind === 'custom' ? (s.name ?? t('supplements.custom')) : t(`supplements.kinds.${s.kind}`);
          return (
            <Pressable
              key={s.id}
              onPress={() => void useSupplements.getState().toggle(userId, s.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[styles.chip, { backgroundColor: on ? theme.doneRow : theme.surface2, borderColor: on ? theme.ok : 'transparent' }]}>
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={on ? theme.okText : theme.ink2} />
              <Text variant="label" numberOfLines={1}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, maxWidth: '100%' },
});
