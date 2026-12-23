import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, PagePadding, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatRest } from '@/lib/workout-math';

/** Le repos entre deux séries, affiché là où il a lieu. Le toucher le change. */
export function RestGap({ seconds, after, onPress }: { seconds: number; after: string; onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const text = seconds ? formatRest(seconds) : t('workout.restNone');
  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8, left: 60, right: 60 }}
      accessibilityRole="button"
      accessibilityLabel={`${t('workout.restAfter', { set: after })}, ${text}`}
      style={({ pressed }) => [styles.gap, pressed && { opacity: 0.6 }]}>
      <View style={[styles.pill, { backgroundColor: theme.surface2 }]}>
        <Ionicons name="timer-outline" size={14} color={theme.ink} />
        <Text variant="caption" style={styles.time}>
          {text}
        </Text>
      </View>
    </Pressable>
  );
}

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  /** nom de la série touchée (« série 1 ») ; null : on règle toutes les séries */
  after: string | null;
  /** repos après cette série */
  current: number;
  /** repos commun, null si les séries n'ont pas toutes le même */
  common: number | null;
  onPick: (seconds: number, all: boolean) => void;
};

/** Réglage d'un temps de repos, pour une seule série ou pour toutes : on tape les chiffres. */
export function RestSheet(props: SheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet visible={props.visible} onClose={props.onClose} title={t('workout.restTitle')}>
      <RestPad key={props.after} {...props} />
    </Sheet>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'] as const;

/** Comme sur un minuteur, les chiffres se remplissent par la droite : 130 donne 1 min 30, et 15 donne 15 s. */
function RestPad({ after, current, common, onPick }: SheetProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [scope, setScope] = useState<'one' | 'all'>(after ? 'one' : 'all');
  /** null : rien n'est encore tapé, on montre le repos actuel */
  const [typed, setTyped] = useState<string | null>(null);
  const saved = (scope === 'one' ? current : common) ?? 0;
  const minutes = typed === null ? Math.floor(saved / 60) : Number(typed.slice(0, -2));
  const seconds = typed === null ? saved % 60 : Number(typed.slice(-2));
  const total = minutes * 60 + seconds;

  const press = (key: string) =>
    setTyped((v) => {
      if (key === 'delete') return v?.slice(0, -1) ?? '';
      const next = `${v ?? ''}${key}`.replace(/^0+/, '');
      return next.length > 3 ? v : next;
    });

  const part = (value: string, unit: string) => (
    <View style={[styles.part, { backgroundColor: theme.bg }]}>
      <Text variant="hero" tone={typed === null ? 'ink2' : 'ink'} style={styles.digits}>
        {value}
      </Text>
      <Text variant="label" tone="ink2">
        {unit}
      </Text>
    </View>
  );

  return (
    <View style={styles.sheet}>
      {after ? (
        <Segmented
          items={[
            { key: 'one', label: t('workout.restAfter', { set: after }) },
            { key: 'all', label: t('workout.restAfterAll') },
          ]}
          value={scope}
          onChange={setScope}
        />
      ) : (
        <Text tone="ink2">{t('workout.restAllHint')}</Text>
      )}
      <View style={styles.parts} accessible accessibilityLabel={total ? formatRest(total) : t('workout.restNone')}>
        {part(String(minutes), 'min')}
        {part(String(seconds).padStart(2, '0'), 's')}
      </View>
      <View style={styles.pad}>
        {KEYS.map((key) =>
          key ? (
            <Pressable
              key={key}
              onPress={() => press(key)}
              accessibilityRole="button"
              accessibilityLabel={key === 'delete' ? t('workout.restErase') : key}
              style={({ pressed }) => [styles.key, { backgroundColor: pressed ? theme.ghost : theme.surface2 }]}>
              {key === 'delete' ? (
                <Ionicons name="backspace-outline" size={24} color={theme.ink} />
              ) : (
                <Text variant="number">{key}</Text>
              )}
            </Pressable>
          ) : (
            <View key="blank" style={styles.key} />
          ),
        )}
      </View>
      {/* le bouton redit le temps en clair : 90 devient « 1 min 30 » */}
      <Button
        label={total ? t('workout.restSave', { time: formatRest(total) }) : t('workout.restNone')}
        onPress={() => onPick(total, scope === 'all')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { alignSelf: 'center', height: 30, justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 24, paddingHorizontal: 10, borderRadius: Radius.pill },
  time: { fontFamily: Fonts.semibold },
  sheet: { paddingHorizontal: PagePadding, paddingTop: Spacing.one, gap: Spacing.three },
  parts: { flexDirection: 'row', gap: Spacing.two },
  part: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two, borderRadius: Radius.md },
  digits: { fontVariant: ['tabular-nums'] },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.two },
  key: { width: '31.5%', height: 50, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});
