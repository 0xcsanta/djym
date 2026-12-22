import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fetchLabelRemaining, plausible, readLabelPhoto, type Per100 } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';

type Values = Per100 & { name: string; grams: number };
const KEYS = ['kcal', 'protein', 'carbs', 'fat'] as const;
const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(Math.round(n * 10) / 10));

/**
 * Tableau nutritionnel d'un emballage, pour 100 g : recopié à la main, ou rempli par une photo
 * (1 par jour, quota à part des photos de repas). Dans tous les cas la personne relit avant de continuer.
 */
export function LabelMode({ lang, initial, onDone }: { lang: 'fr' | 'en'; initial: Values | null; onDone: (v: Values) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [name, setName] = useState(initial?.name ?? '');
  const [vals, setVals] = useState({ kcal: str(initial?.kcal), protein: str(initial?.protein), carbs: str(initial?.carbs), fat: str(initial?.fat) });
  const [serving, setServing] = useState(initial?.grams ?? 100);
  // null = quota inconnu (hors ligne) : on garde la saisie à la main, sans proposer la photo
  const [left, setLeft] = useState<number | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'read'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchLabelRemaining().then((n) => alive && setLeft(n));
    return () => {
      alive = false;
    };
  }, []);

  const read = async (source: 'camera' | 'library') => {
    setError(null);
    setState('busy');
    const res = await readLabelPhoto(source, lang);
    if (!res.ok) {
      setState('idle');
      if (res.error === 'daily_limit') setLeft(0);
      if (res.error !== 'cancel') setError(t(`nutrition.label.errors.${res.error}`));
      return;
    }
    const { label } = res;
    if (label.name) setName((n) => n || label.name);
    setVals({ kcal: str(label.kcal), protein: str(label.protein), carbs: str(label.carbs), fat: str(label.fat) });
    if (label.serving) setServing(label.serving);
    setLeft(res.remaining);
    setState('read');
  };

  const num = Object.fromEntries(KEYS.map((k) => [k, parseNum(vals[k])])) as Per100;
  const complete = KEYS.every((k) => Number.isFinite(num[k]));
  const bounded = complete && num.kcal <= 900 && KEYS.every((k) => k === 'kcal' || num[k] <= 100);
  const field = (key: (typeof KEYS)[number]) => (
    <View style={styles.flex}>
      <TextField
        label={t(`nutrition.manualSheet.${key}`)}
        value={vals[key]}
        onChangeText={(s) => setVals((v) => ({ ...v, [key]: s.replace(/[^0-9.,]/g, '').slice(0, 5) }))}
        keyboardType="decimal-pad"
        inputMode="decimal"
      />
    </View>
  );

  return (
    <>
      <Text>{t('nutrition.label.intro')}</Text>
      {state === 'busy' ? (
        <View style={styles.busy}>
          <ActivityIndicator color={theme.accentText} />
          <Text tone="ink2">{t('nutrition.label.reading')}</Text>
        </View>
      ) : state === 'read' ? (
        <View style={[styles.box, { backgroundColor: theme.surface2 }]}>
          <Ionicons name="sparkles-outline" size={18} color={theme.accentText} />
          <Text variant="caption" style={styles.flex} accessibilityLiveRegion="polite">
            {t('nutrition.label.check')}
          </Text>
        </View>
      ) : left ? (
        <>
          <View style={[styles.box, { backgroundColor: theme.surface2 }]}>
            <Ionicons name="shield-checkmark-outline" size={18} color={theme.ink2} />
            <Text variant="caption" tone="ink2" style={styles.flex}>
              {t('nutrition.label.privacy')}
            </Text>
          </View>
          <Button
            variant="secondary"
            label={t('nutrition.label.camera')}
            icon={<Ionicons name="camera" size={20} color={theme.ink} />}
            onPress={() => read('camera')}
          />
          <Button variant="ghost" label={t('nutrition.ai.library')} onPress={() => read('library')} />
        </>
      ) : left === 0 ? (
        <Text variant="caption" tone="ink2">
          {t('nutrition.label.none')}
        </Text>
      ) : null}
      {error ? (
        <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <TextField
        label={t('nutrition.manualSheet.name')}
        placeholder={t('nutrition.label.namePlaceholder')}
        value={name}
        onChangeText={(s) => setName(s.slice(0, 120))}
        maxLength={120}
      />
      <Text variant="bodyStrong">{t('nutrition.label.per100')}</Text>
      <View style={styles.row}>
        {field('kcal')}
        {field('protein')}
      </View>
      <View style={styles.row}>
        {field('carbs')}
        {field('fat')}
      </View>
      {complete && !bounded ? (
        <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
          {t('nutrition.label.tooHigh')}
        </Text>
      ) : complete && !plausible(num) ? (
        <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {t('nutrition.label.odd')}
        </Text>
      ) : null}
      <Button
        label={t('nutrition.label.next')}
        disabled={!name.trim() || !bounded || state === 'busy'}
        onPress={() => onDone({ ...num, name: name.trim(), grams: serving })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: Spacing.two },
  box: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: Radius.md, alignItems: 'flex-start' },
  busy: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 56 },
});
