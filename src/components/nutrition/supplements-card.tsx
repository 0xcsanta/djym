import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FoodArt } from '@/components/nutrition/food-art';
import { Pop } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Radius, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSupplements, useUserSupplements } from '@/lib/supplements';

/** Compléments du jour, sous les repas : on les coche ici, la carte ouvre la page pour en ajouter. */
export function SupplementsCard({ userId, onError }: { userId: string; onError: (text: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { list, today } = useUserSupplements(userId);

  useEffect(() => {
    void useSupplements.getState().load(userId);
  }, [userId]);

  const done = list.filter((s) => today.includes(s.id)).length;
  const all = list.length > 0 && done === list.length;
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <Pressable
        onPress={() => router.push('/supplements')}
        accessibilityRole="button"
        style={({ pressed }) => [styles.head, pressed && { opacity: 0.6 }]}>
        <FoodArt name="supplements" size={52} />
        <View style={styles.flex}>
          <Text variant="heading">{t('supplements.title')}</Text>
          {list.length ? (
            <Text variant="label" tone={all ? 'okText' : 'ink2'}>
              {t('today.taken', { count: done, total: list.length })}
            </Text>
          ) : null}
        </View>
        {list.length ? (
          <Ionicons name="chevron-forward" size={20} color={theme.ink2} />
        ) : (
          <View style={[styles.plus, { backgroundColor: theme.primary }]}>
            <Ionicons name="add" size={24} color={theme.onPrimary} />
          </View>
        )}
      </Pressable>
      {list.map((s) => {
        const taken = today.includes(s.id);
        return (
          <Pressable
            key={s.id}
            onPress={async () => {
              if (!(await useSupplements.getState().toggle(userId, s.id))) onError(t('supplements.offline'));
            }}
            accessibilityRole="checkbox"
            aria-checked={taken}
            style={({ pressed }) => [styles.row, { borderTopColor: theme.line }, pressed && { opacity: 0.6 }]}>
            <Text style={styles.flex} tone={taken ? 'ink2' : 'ink'} numberOfLines={2}>
              {s.kind === 'custom' ? (s.name ?? t('supplements.custom')) : t(`supplements.kinds.${s.kind}`)}
              {s.dose ? (
                <Text variant="label" tone="ink2">
                  {'  '}
                  {s.dose}
                </Text>
              ) : null}
            </Text>
            <Pop on={taken}>
              <Ionicons name={taken ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={taken ? theme.okText : theme.ink2} />
            </Pop>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: Radius.lg, paddingHorizontal: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76 },
  plus: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TouchTarget + 4, borderTopWidth: 1, paddingVertical: 6, paddingRight: 4 },
});
