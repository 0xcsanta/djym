import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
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

export type RestRow = { key: string; name: string; seconds: number };

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  /** chaque série et le repos qui la suit */
  rows: RestRow[];
  /** série ouverte en premier ; sinon la première de la liste */
  start: string | null;
  /** enregistré à chaque chiffre tapé ; `key` null : toutes les séries */
  onChange: (key: string | null, seconds: number) => void;
};

/** Réglage du repos après chaque série : on choisit la série, puis on tape les minutes et les secondes. */
export function RestSheet({ visible, onClose, ...props }: SheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet visible={visible} onClose={onClose} title={t('workout.restTitle')}>
      <RestPad key={props.start} onDone={onClose} {...props} />
    </Sheet>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'] as const;
/** limite de la base */
const MAX_REST = 3600;

type Part = 'minutes' | 'seconds';
const split = (total: number) => ({ minutes: Math.floor(total / 60), seconds: total % 60 });

function RestPad({ rows, start, onChange, onDone }: Omit<SheetProps, 'visible' | 'onClose'> & { onDone: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [key, setKey] = useState(start);
  const row = rows.find((r) => r.key === key) ?? rows[0];
  const saved = row?.seconds ?? 0;
  const [part, setPart] = useState<Part>(saved > 0 && saved < 60 ? 'seconds' : 'minutes');
  /** ce qui est en train d'être tapé ; null : le prochain chiffre remplace la case */
  const [typed, setTyped] = useState<Record<Part, number> | null>(null);
  const shown = typed ?? split(saved);
  const strip = useRef<ScrollViewInstance>(null);

  const press = (digit: string) => {
    const now = typed ? String(typed[part]) : '';
    const next = { ...shown, [part]: Number(digit === 'delete' ? now.slice(0, -1) : now + digit) };
    const total = next.minutes * 60 + next.seconds;
    if (next[part] > 99 || total > MAX_REST) return;
    setTyped(next);
    onChange(row?.key ?? null, total);
  };

  return (
    <View style={styles.sheet}>
      {rows.length > 1 ? (
        <ScrollView
          ref={strip}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.strip}
          contentContainerStyle={styles.rows}
          accessibilityRole="radiogroup">
          {rows.map((r) => {
            const on = r === row;
            const time = r.seconds ? formatRest(r.seconds) : t('workout.restNone');
            return (
              <Pressable
                key={r.key}
                onPress={() => {
                  setKey(r.key);
                  setTyped(null);
                }}
                // la série ouverte peut être loin dans la liste
                onLayout={r.key === start ? (e) => strip.current?.scrollTo({ x: e.nativeEvent.layout.x - 60, animated: false }) : undefined}
                accessibilityRole="radio"
                aria-checked={on}
                accessibilityLabel={`${r.name}, ${time}`}
                style={({ pressed }) => [styles.row, { backgroundColor: on ? theme.ink : theme.surface2 }, pressed && { opacity: 0.8 }]}>
                <Text variant="caption" style={{ color: on ? theme.bg : theme.ink2 }}>
                  {r.name}
                </Text>
                <Text variant="label" style={[styles.time, { color: on ? theme.bg : theme.ink }]}>
                  {time}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.parts}>
        {(['minutes', 'seconds'] as const).map((p) => (
          <Pressable
            key={p}
            onPress={() => {
              setPart(p);
              setTyped(null);
            }}
            accessibilityRole="radio"
            aria-checked={p === part}
            accessibilityLabel={`${t(`workout.fields.${p}`)}, ${shown[p]}`}
            style={[styles.part, { backgroundColor: theme.bg, borderColor: p === part ? theme.primary : theme.bg }]}>
            <Text variant="display" style={styles.digits}>
              {shown[p]}
            </Text>
            <Text tone="ink2">{p === 'minutes' ? 'min' : 's'}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.pad}>
        {KEYS.map((k) =>
          k ? (
            <Pressable
              key={k}
              onPress={() => press(k)}
              accessibilityRole="button"
              accessibilityLabel={k === 'delete' ? t('workout.restErase') : k}
              style={({ pressed }) => [styles.key, { backgroundColor: pressed ? theme.ghost : theme.surface2 }]}>
              {k === 'delete' ? <Ionicons name="backspace-outline" size={24} color={theme.ink} /> : <Text variant="number">{k}</Text>}
            </Pressable>
          ) : (
            <View key="blank" style={styles.key} />
          ),
        )}
      </View>

      <View style={styles.buttons}>
        {rows.length > 1 ? (
          <Button
            variant="secondary"
            label={t('workout.restApplyAll')}
            disabled={rows.every((r) => r.seconds === saved)}
            onPress={() => {
              setTyped(null);
              onChange(null, saved);
            }}
          />
        ) : null}
        <Button label={t('workout.restDone')} onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { alignSelf: 'center', height: 30, justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 24, paddingHorizontal: 10, borderRadius: Radius.pill },
  time: { fontFamily: Fonts.semibold },
  sheet: { paddingHorizontal: PagePadding, paddingTop: Spacing.one, gap: 12 },
  // défile jusqu'aux bords du panneau
  strip: { marginHorizontal: -PagePadding, flexGrow: 0 },
  rows: { gap: Spacing.two, paddingHorizontal: PagePadding },
  row: { minWidth: 76, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.md, alignItems: 'center' },
  parts: { flexDirection: 'row', gap: Spacing.two },
  part: {
    flex: 1,
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 2,
    borderRadius: Radius.md,
  },
  digits: { fontVariant: ['tabular-nums'] },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6 },
  key: { width: '32%', height: 46, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  buttons: { gap: Spacing.two },
});
