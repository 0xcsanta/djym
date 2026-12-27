import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { PHOTO_TRAITS, type PhotoTrait } from '@/lib/morpho-rules';
import type { Tape } from '@/lib/morphology';
import { parseNum } from '@/lib/parse-num';
import { GIRTHS, type Girth } from '@/lib/silhouette';

type Key = PhotoTrait | Girth;
const KEYS: Key[] = [...PHOTO_TRAITS, ...GIRTHS];
const isGirth = (k: Key): k is Girth => (GIRTHS as readonly string[]).includes(k);
const INCH = 2.54;

type Props = { found: Tape; tape: Tape; onSave: (tape: Tape) => void; onClose: () => void };

/** Vraies mesures au mètre ruban, à côté de celles de la photo : on voit tout de suite de combien djym se trompe. */
export function TapeSheet({ found, tape, onSave, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const unit = i18n.language.startsWith('en') ? INCH : 1;
  const show = (cm: number) => new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1, useGrouping: false }).format(cm / unit);
  const [texts, setTexts] = useState<Partial<Record<Key, string>>>(() =>
    Object.fromEntries(KEYS.filter((k) => tape[k]).map((k) => [k, show(tape[k]!)])),
  );
  const [copied, setCopied] = useState(false);

  const read = (k: Key) => {
    const v = parseNum(texts[k] ?? '') * unit;
    return v > 0 && v < 300 ? v : null;
  };
  const values = Object.fromEntries(KEYS.flatMap((k) => (read(k) ? [[k, read(k)!]] : []))) as Tape;
  const name = (k: Key) => (isGirth(k) ? t(`morpho.girths.${k}`) : t(`morpho.traits.${k}.name`));
  const both = KEYS.filter((k) => values[k] && found[k]);

  const copy = async () => {
    // en cm, avec des points-virgules : s'ouvre tel quel dans un tableur
    const cm = (v: number) => v.toFixed(1).replace('.', ',');
    const lines = both.map((k) => [name(k), cm(found[k]!), cm(values[k]!), cm(found[k]! - values[k]!)].join(';'));
    try {
      await navigator.clipboard.writeText([t('morpho.tape.columns'), ...lines].join('\n'));
      setCopied(true);
    } catch {
      // presse-papiers refusé : rien à copier
    }
  };

  return (
    <Sheet visible onClose={onClose} title={t('morpho.tape.title')}>
      <View style={styles.pad}>
        <Text tone="ink2">{t('morpho.tape.hint')}</Text>
        {KEYS.map((k) => {
          const real = values[k];
          const seen = found[k];
          const gap = real && seen ? seen - real : null;
          const hint = [
            seen ? t('morpho.tape.found', { value: t('morpho.photo.lengthValue', { value: show(seen) }) }) : null,
            gap === null ? null : t('morpho.tape.gap', { value: t('morpho.photo.lengthValue', { value: `${gap > 0 ? '+' : ''}${show(gap)}` }) }),
          ];
          return (
            <View key={k} style={styles.item}>
              <TextField
                label={name(k)}
                value={texts[k] ?? ''}
                onChangeText={(s) => {
                  setCopied(false);
                  setTexts({ ...texts, [k]: s.slice(0, 6) });
                }}
                inputMode="decimal"
                placeholder={t('morpho.tape.unit')}
                hint={hint.filter(Boolean).join(' ')}
              />
              <Text variant="caption" tone="ink2">
                {t(`morpho.tape.how.${k}`)}
              </Text>
            </View>
          );
        })}
        <Button
          label={t('morpho.tape.save')}
          onPress={() => {
            onSave(values);
            onClose();
          }}
        />
        <Button variant="ghost" label={t(copied ? 'morpho.tape.copied' : 'morpho.tape.copy')} disabled={!both.length} onPress={copy} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  pad: { gap: 20, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  item: { gap: 4 },
});
