import { useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AddFoodSheet } from '@/components/nutrition/add-food-sheet';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/page';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { portion } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';
import { MAX_INGREDIENTS, type Ingredient } from '@/lib/recipes';

/** Ingrédient en cours de saisie : les grammes restent du texte, et `key` suit la ligne si on en retire une autre. */
export type Line = { key: number; item: Ingredient; grams: string };

export const fmtGrams = (n: number) => String(Math.round(n * 10) / 10);
export const cleanGrams = (s: string) => s.replace(/[^0-9.,]/g, '').slice(0, 7);

export const toLines = (items: Ingredient[]): Line[] => items.map((item, key) => ({ key, item, grams: fmtGrams(item.grams) }));
export const addLine = (all: Line[], item: Ingredient): Line[] =>
  all.length < MAX_INGREDIENTS ? [...all, { key: Math.max(-1, ...all.map((x) => x.key)) + 1, item, grams: fmtGrams(item.grams) }] : all;

/** Ingrédients avec le poids tapé, et si tous ces poids sont utilisables. */
export function readLines(lines: Line[]): { items: Ingredient[]; ok: boolean } {
  const items = lines.map((l) => ({ ...l.item, grams: parseNum(l.grams) }));
  return { items, ok: items.every((it) => it.grams > 0 && it.grams <= 5000) };
}

type Props = {
  userId: string;
  lines: Line[];
  onChange: Dispatch<SetStateAction<Line[]>>;
  /** bouton du panneau de recherche, ex. « Ajouter à la recette » */
  saveLabel: string;
};

/** Liste d'ingrédients avec leur poids en grammes, et le bouton pour en chercher un autre. */
export function IngredientLines({ userId, lines, onChange, saveLabel }: Props) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const { items } = readLines(lines);

  return (
    <View>
      {lines.map((l, i) => (
        <SwipeToDelete key={l.key} kind="ingredient" name={l.item.name} onDelete={() => onChange((all) => all.filter((x) => x.key !== l.key))}>
          <GramsLine
            item={l.item}
            grams={items[i].grams}
            text={l.grams}
            onChangeText={(s) => onChange((all) => all.map((x) => (x.key === l.key ? { ...x, grams: s } : x)))}>
            <IconButton
              icon="close"
              size={20}
              tone="ink2"
              label={t('nutrition.recipes.removeIngredient', { name: l.item.name })}
              onPress={() => onChange((all) => all.filter((x) => x.key !== l.key))}
            />
          </GramsLine>
        </SwipeToDelete>
      ))}
      {lines.length < MAX_INGREDIENTS ? (
        <Button variant={lines.length ? 'ghost' : 'secondary'} label={t('nutrition.recipes.addIngredient')} onPress={() => setAdding(true)} />
      ) : null}
      {adding ? (
        <AddFoodSheet
          userId={userId}
          saveLabel={saveLabel}
          onClose={() => setAdding(false)}
          onIngredient={(item) => onChange((all) => addLine(all, item))}
        />
      ) : null}
    </View>
  );
}

type GramsLineProps = { item: Ingredient; grams: number; text: string; onChangeText: (s: string) => void; children?: ReactNode };

/** Un ingrédient, ses calories et son poids à taper. `children` : bouton à droite, qui va jusqu'au bord de l'écran. */
export function GramsLine({ item, grams, text, onChangeText, children }: GramsLineProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={[styles.line, !!children && styles.toEdge, { borderTopColor: theme.line }]}>
      <View style={styles.flex}>
        <Text variant="bodyStrong">{item.name}</Text>
        <Text variant="caption" tone="ink2">
          {t('nutrition.kcal', { n: Math.round(grams > 0 ? portion(item, grams).kcal : 0) })}
        </Text>
      </View>
      <TextInput
        value={text}
        onChangeText={(s) => onChangeText(cleanGrams(s))}
        keyboardType="decimal-pad"
        inputMode="decimal"
        selectTextOnFocus
        accessibilityLabel={`${item.name}, ${t('nutrition.quantity')}`}
        style={[styles.input, { backgroundColor: theme.input, color: theme.ink }]}
      />
      <Text tone="ink2">g</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 60, paddingVertical: 8, borderTopWidth: 1 },
  toEdge: { marginRight: -10 },
  input: {
    width: 76,
    minWidth: 0,
    height: TouchTarget,
    borderRadius: Radius.md,
    textAlign: 'center',
    fontFamily: Fonts.displayBold,
    fontSize: 17,
  },
});
