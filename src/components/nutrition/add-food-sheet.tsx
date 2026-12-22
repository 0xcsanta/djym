import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BarcodeCamera, type CameraError } from '@/components/nutrition/barcode-camera';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { canScanBarcode, scanBarcodePhoto } from '@/lib/barcode';
import {
  analyzeMealPhoto,
  fetchProduct,
  isBarcode,
  MEALS,
  portion,
  searchFoods,
  useNutrition,
  useRecentFoods,
  type AiItem,
  type AiResult,
  type EntrySource,
  type Food,
  type Meal,
  type NewEntry,
  type Per100,
} from '@/lib/nutrition';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Ce qu'on est en train d'ajouter : un aliment avec ses valeurs pour 100 g. */
type Picked = Per100 & { name: string; grams: number; source: EntrySource; foodCode: number | null; barcode: string | null; note?: string };

type Mode = 'search' | 'portion' | 'barcode' | 'manual' | 'photo' | 'review';

type Props = {
  userId: string;
  day: string;
  meal: Meal;
  aiRemaining: number | null;
  onClose: () => void;
  /** message à afficher sous le journal (erreur ou confirmation) */
  onNotice: (text: string, error: boolean) => void;
  onAiUsed: (remaining: number) => void;
};

/** Chiffre saisi au clavier (« 12,5 » accepté). NaN si vide ou invalide. */
export const parseNum = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** Ajouter un aliment au journal : recherche Ciqual, récents, code-barres, saisie manuelle ou photo (IA). */
export function AddFoodSheet({ userId, day, meal: initialMeal, aiRemaining, onClose, onNotice, onAiUsed }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const lang = i18n.language.startsWith('en') ? 'en' : 'fr';
  const [mode, setMode] = useState<Mode>('search');
  const [meal, setMeal] = useState<Meal>(initialMeal);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [aiItems, setAiItems] = useState<AiItem[]>([]);
  const [aiLeft, setAiLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (entries: NewEntry[]) => {
    setBusy(true);
    const res = await useNutrition.getState().add(userId, entries);
    setBusy(false);
    if (res.ok) {
      onNotice(t('nutrition.saved'), false);
      onClose();
    } else {
      onNotice(t(res.error === 'limit' ? 'nutrition.limit' : res.error === 'consent' ? 'consent.required' : 'nutrition.offline'), true);
    }
  };

  const savePicked = (p: Picked) => {
    const v = portion(p, p.grams);
    void save([
      { eatenOn: day, meal, name: p.name, grams: p.grams, ...v, source: p.source, foodCode: p.foodCode, barcode: p.barcode },
    ]);
  };

  const pick = (p: Picked) => {
    setPicked(p);
    setMode('portion');
  };

  const title =
    mode === 'barcode'
      ? t('nutrition.scan.title')
      : mode === 'manual'
        ? t('nutrition.manualSheet.title')
        : mode === 'photo' || mode === 'review'
          ? t('nutrition.ai.title')
          : t('nutrition.addTo', { meal: t(`nutrition.meals.${meal}`) });

  return (
    <Sheet visible onClose={onClose} title={title}>
      <View style={styles.body}>
        {mode !== 'search' && mode !== 'review' ? (
          <Pressable onPress={() => setMode(mode === 'portion' && picked?.source === 'off' ? 'barcode' : 'search')} accessibilityRole="button" style={styles.back}>
            <Ionicons name="chevron-back" size={18} color={theme.accentText} />
            <Text variant="label" tone="accentText">
              {t('nutrition.search')}
            </Text>
          </Pressable>
        ) : null}

        <MealChips value={meal} onChange={setMeal} />

        {mode === 'search' ? (
          <SearchMode
            userId={userId}
            lang={lang}
            aiRemaining={aiRemaining}
            onPick={pick}
            onMode={setMode}
          />
        ) : null}

        {mode === 'portion' && picked ? (
          <PortionMode picked={picked} busy={busy} onChange={setPicked} onSave={() => savePicked(picked)} />
        ) : null}

        {mode === 'barcode' ? <BarcodeMode lang={lang} onPick={pick} /> : null}

        {mode === 'manual' ? (
          <ManualMode
            busy={busy}
            onSave={(name, v) =>
              save([{ eatenOn: day, meal, name, grams: null, ...v, source: 'manual', foodCode: null, barcode: null }])
            }
          />
        ) : null}

        {mode === 'photo' ? (
          <PhotoMode
            lang={lang}
            aiRemaining={aiRemaining}
            onResult={(res) => {
              if (res.ok) {
                setAiItems(res.items);
                setAiLeft(res.remaining);
                onAiUsed(res.remaining);
                setMode('review');
              }
            }}
          />
        ) : null}

        {mode === 'review' ? (
          <ReviewMode
            items={aiItems}
            left={aiLeft}
            busy={busy}
            onChange={setAiItems}
            onSave={() =>
              save(
                aiItems.map((it) => ({
                  eatenOn: day,
                  meal,
                  name: it.name,
                  grams: it.grams,
                  ...portion(it, it.grams),
                  source: 'ai' as const,
                  foodCode: it.foodCode,
                  barcode: null,
                })),
              )
            }
          />
        ) : null}
      </View>
    </Sheet>
  );
}

function MealChips({ value, onChange }: { value: Meal; onChange: (m: Meal) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('nutrition.meal')}>
      {MEALS.map((m) => {
        const on = m === value;
        return (
          <Pressable
            key={m}
            onPress={() => onChange(m)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[styles.chip, { backgroundColor: on ? theme.primary : theme.surface2 }]}>
            <Text variant="label" style={{ color: on ? theme.onPrimary : theme.ink }}>
              {t(`nutrition.meals.${m}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function MethodButton({ icon, label, hint, disabled, onPress }: { icon: IconName; label: string; hint?: string; disabled?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.method,
        { backgroundColor: pressed ? theme.line : theme.surface2, opacity: disabled ? 0.5 : 1 },
      ]}>
      <Ionicons name={icon} size={22} color={theme.accentText} />
      <Text variant="label" numberOfLines={1}>
        {label}
      </Text>
      {hint ? (
        <Text variant="caption" tone="ink2" numberOfLines={2} style={styles.center}>
          {hint}
        </Text>
      ) : null}
    </Pressable>
  );
}

function SearchMode({
  userId,
  lang,
  aiRemaining,
  onPick,
  onMode,
}: {
  userId: string;
  lang: 'fr' | 'en';
  aiRemaining: number | null;
  onPick: (p: Picked) => void;
  onMode: (m: Mode) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const recent = useRecentFoods(userId);
  const [query, setQuery] = useState('');
  // résultat de la dernière recherche terminée (null dans foods = hors ligne)
  const [found, setFound] = useState<{ q: string; foods: Food[] | null } | null>(null);
  const q = query.trim();
  const loading = q.length >= 2 && found?.q !== q;
  const offline = !loading && found?.foods === null;
  const results = q.length >= 2 && !loading ? found?.foods : null;

  // recherche 250 ms après la dernière frappe
  useEffect(() => {
    if (q.length < 2) return;
    let alive = true;
    const id = setTimeout(async () => {
      const foods = await searchFoods(q);
      if (alive) setFound({ q, foods });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [q]);

  const name = (f: Food) => (lang === 'en' ? f.nameEn || f.nameFr : f.nameFr);

  return (
    <>
      <TextField
        label={t('nutrition.search')}
        placeholder={t('nutrition.searchPlaceholder')}
        value={query}
        onChangeText={(v) => setQuery(v.slice(0, 60))}
        autoCorrect={false}
        returnKeyType="search"
      />

      {q.length < 2 ? (
        <>
          <View style={styles.methods}>
            <MethodButton
              icon="camera-outline"
              label={t('nutrition.photo')}
              hint={
                aiRemaining === null
                  ? undefined
                  : aiRemaining > 0
                    ? t('nutrition.photoLeft', { count: aiRemaining })
                    : t('nutrition.photoNone')
              }
              disabled={aiRemaining === 0}
              onPress={() => onMode('photo')}
            />
            <MethodButton icon="barcode-outline" label={t('nutrition.barcode')} onPress={() => onMode('barcode')} />
            <MethodButton icon="create-outline" label={t('nutrition.manual')} onPress={() => onMode('manual')} />
          </View>
          {recent.length ? (
            <View style={styles.list}>
              <Text variant="label" tone="ink2">
                {t('nutrition.recent')}
              </Text>
              {recent.map((r) => (
                <ResultRow
                  key={r.key}
                  title={r.name}
                  subtitle={`${t('nutrition.grams', { n: fmt(r.grams) })} · ${t('nutrition.kcal', { n: Math.round(portion(r, r.grams).kcal) })}`}
                  onPress={() => onPick({ ...r })}
                />
              ))}
            </View>
          ) : null}
        </>
      ) : loading ? (
        <ActivityIndicator color={theme.ink2} />
      ) : offline ? (
        <Text tone="danger">{t('nutrition.offline')}</Text>
      ) : results && results.length === 0 ? (
        <Text tone="ink2">{t('nutrition.noResult')}</Text>
      ) : (
        <View style={styles.list}>
          {results?.map((f) => (
            <ResultRow
              key={f.code}
              title={name(f)}
              subtitle={t('nutrition.kcal', { n: Math.round(f.kcal) }) + ' / 100 g'}
              onPress={() =>
                onPick({ ...f, name: name(f), grams: 100, source: 'ciqual', foodCode: f.code, barcode: null })
              }
            />
          ))}
        </View>
      )}
    </>
  );
}

function ResultRow({ title, subtitle, onPress }: { title: string; subtitle: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.result, { borderBottomColor: theme.line }, pressed && { backgroundColor: theme.surface2 }]}>
      <View style={styles.flex}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {title}
        </Text>
        <Text variant="caption" tone="ink2">
          {subtitle}
        </Text>
      </View>
      <Ionicons name="add-circle-outline" size={24} color={theme.accentText} />
    </Pressable>
  );
}

const PRESETS = [50, 100, 150, 200, 250];

function PortionMode({ picked, busy, onChange, onSave }: { picked: Picked; busy: boolean; onChange: (p: Picked) => void; onSave: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [text, setText] = useState(fmt(picked.grams));
  const grams = parseNum(text);
  const valid = Number.isFinite(grams) && grams > 0 && grams <= 5000;
  const v = portion(picked, valid ? grams : 0);
  // portion indiquée sur l'emballage, proposée en premier (valeur de départ, pas celle en cours de saisie)
  const [serving] = useState(picked.source === 'off' ? picked.grams : null);
  const presets = serving && !PRESETS.includes(serving) ? [serving, ...PRESETS] : PRESETS;

  const set = (g: number) => {
    setText(fmt(g));
    onChange({ ...picked, grams: g });
  };

  return (
    <>
      <View style={styles.gap1}>
        <Text variant="heading">{picked.name}</Text>
        <Text variant="caption" tone="ink2">
          {t('nutrition.per100', { kcal: fmt(picked.kcal), p: fmt(picked.protein), c: fmt(picked.carbs), f: fmt(picked.fat) })}
        </Text>
        {picked.note ? (
          <Text variant="caption" tone="ink2">
            {picked.note}
          </Text>
        ) : null}
      </View>
      <TextField
        label={t('nutrition.quantity')}
        value={text}
        onChangeText={(s) => {
          const clean = s.replace(/[^0-9.,]/g, '').slice(0, 6);
          setText(clean);
          const g = parseNum(clean);
          if (Number.isFinite(g) && g > 0) onChange({ ...picked, grams: Math.min(5000, g) });
        }}
        keyboardType="decimal-pad"
        inputMode="decimal"
      />
      <View style={styles.chips}>
        {presets.map((g) => (
          <Pressable
            key={g}
            onPress={() => set(g)}
            accessibilityRole="button"
            style={[styles.chip, { backgroundColor: grams === g ? theme.primary : theme.surface2 }]}>
            <Text variant="label" style={{ color: grams === g ? theme.onPrimary : theme.ink }}>
              {t('nutrition.grams', { n: g })}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text variant="bodyStrong">
        {t('nutrition.total', { kcal: Math.round(v.kcal), p: fmt(v.protein), c: fmt(v.carbs), f: fmt(v.fat) })}
      </Text>
      <Button label={t('nutrition.save')} disabled={!valid} loading={busy} onPress={onSave} />
    </>
  );
}

function BarcodeMode({ lang, onPick }: { lang: 'fr' | 'en'; onPick: (p: Picked) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [camera, setCamera] = useState(canScanBarcode);
  const [cameraError, setCameraError] = useState<CameraError | null>(null);

  const find = async (c: string) => {
    setError(null);
    setBusy(true);
    const res = await fetchProduct(c, lang);
    setBusy(false);
    if (res === 'none') return setError(t('nutrition.scan.notFound'));
    if (res === 'offline') return setError(t('nutrition.offline'));
    onPick({
      name: res.brand ? `${res.name} (${res.brand})` : res.name,
      kcal: res.kcal,
      protein: res.protein,
      carbs: res.carbs,
      fat: res.fat,
      grams: res.serving ?? 100,
      source: 'off',
      foodCode: null,
      barcode: res.barcode,
      note: [res.serving ? t('nutrition.scan.serving', { n: fmt(res.serving) }) : null, t('nutrition.scan.source')]
        .filter(Boolean)
        .join('\n'),
    });
  };

  // code lu par la caméra : on l'éteint et on cherche le produit
  const found = (c: string) => {
    setCamera(false);
    setCode(c);
    void find(c);
  };

  const photo = async () => {
    setError(null);
    const res = await scanBarcodePhoto();
    if (res === 'cancel') return;
    if (res === 'none') return setError(t('nutrition.scan.notRead'));
    if (res === 'load') return setError(t('nutrition.offline'));
    found(res);
  };

  return (
    <>
      {camera ? (
        <BarcodeCamera
          onFound={found}
          onError={(e) => {
            setCamera(false);
            setCameraError(e);
          }}
        />
      ) : canScanBarcode && !busy ? (
        <>
          {cameraError ? (
            <Text variant="caption" tone="ink2" accessibilityLiveRegion="polite">
              {t(`nutrition.scan.camera.${cameraError}`)}
            </Text>
          ) : null}
          <Button
            variant="secondary"
            label={t('nutrition.scan.again')}
            icon={<Ionicons name="barcode-outline" size={20} color={theme.ink} />}
            onPress={() => {
              setError(null);
              setCameraError(null);
              setCode('');
              setCamera(true);
            }}
          />
          {cameraError && cameraError !== 'load' ? <Button variant="ghost" label={t('nutrition.scan.photo')} onPress={photo} /> : null}
        </>
      ) : null}
      <TextField
        label={t('nutrition.scan.digits')}
        placeholder={t('nutrition.scan.placeholder')}
        value={code}
        onChangeText={(s) => setCode(s.replace(/[^0-9]/g, '').slice(0, 14))}
        keyboardType="number-pad"
        inputMode="numeric"
        error={error}
      />
      <Button label={t('nutrition.scan.find')} disabled={!isBarcode(code)} loading={busy} onPress={() => find(code)} />
      <Text variant="caption" tone="ink2">
        {t('nutrition.scan.source')}
      </Text>
    </>
  );
}

function ManualMode({ busy, onSave }: { busy: boolean; onSave: (name: string, v: Per100) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [vals, setVals] = useState({ kcal: '', protein: '', carbs: '', fat: '' });
  const kcal = parseNum(vals.kcal);
  const opt = (s: string) => {
    const x = parseNum(s);
    return Number.isFinite(x) && x >= 0 ? Math.min(1000, x) : 0;
  };
  const valid = name.trim().length > 0 && Number.isFinite(kcal) && kcal >= 0 && kcal <= 10000;
  const field = (key: keyof typeof vals) => (
    <View style={styles.flex}>
      <TextField
        label={t(`nutrition.manualSheet.${key}`)}
        value={vals[key]}
        onChangeText={(s) => setVals((v) => ({ ...v, [key]: s.replace(/[^0-9.,]/g, '').slice(0, 6) }))}
        keyboardType="decimal-pad"
        inputMode="decimal"
      />
    </View>
  );
  return (
    <>
      <TextField
        label={t('nutrition.manualSheet.name')}
        placeholder={t('nutrition.manualSheet.namePlaceholder')}
        value={name}
        onChangeText={(s) => setName(s.slice(0, 120))}
        maxLength={120}
      />
      <Text variant="caption" tone="ink2">
        {t('nutrition.manualSheet.hint')}
      </Text>
      <View style={styles.row2}>
        {field('kcal')}
        {field('protein')}
      </View>
      <View style={styles.row2}>
        {field('carbs')}
        {field('fat')}
      </View>
      <Button
        label={t('nutrition.save')}
        disabled={!valid}
        loading={busy}
        onPress={() => onSave(name.trim(), { kcal, protein: opt(vals.protein), carbs: opt(vals.carbs), fat: opt(vals.fat) })}
      />
    </>
  );
}

function PhotoMode({ lang, aiRemaining, onResult }: { lang: 'fr' | 'en'; aiRemaining: number | null; onResult: (r: AiResult) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (source: 'camera' | 'library') => {
    setError(null);
    setBusy(true);
    const res = await analyzeMealPhoto(source, lang);
    setBusy(false);
    if (!res.ok) {
      if (res.error !== 'cancel') setError(t(`nutrition.ai.errors.${res.error}`));
      return;
    }
    onResult(res);
  };

  const none = aiRemaining === 0;
  return (
    <>
      <Text>{t('nutrition.ai.intro')}</Text>
      <View style={[styles.privacy, { backgroundColor: theme.surface2 }]}>
        <Ionicons name="shield-checkmark-outline" size={18} color={theme.ink2} />
        <Text variant="caption" tone="ink2" style={styles.flex}>
          {t('nutrition.ai.privacy')}
        </Text>
      </View>
      {busy ? (
        <View style={styles.busy}>
          <ActivityIndicator color={theme.accentText} />
          <Text tone="ink2">{t('nutrition.ai.analyzing')}</Text>
        </View>
      ) : (
        <>
          <Button
            label={t('nutrition.ai.camera')}
            disabled={none}
            icon={<Ionicons name="camera" size={20} color={theme.onPrimary} />}
            onPress={() => run('camera')}
          />
          <Button variant="secondary" label={t('nutrition.ai.library')} disabled={none} onPress={() => run('library')} />
        </>
      )}
      <Text variant="caption" tone={none ? 'danger' : 'ink2'}>
        {none
          ? t('nutrition.photoNone')
          : aiRemaining !== null
            ? t('nutrition.photoLeft', { count: aiRemaining })
            : ''}
      </Text>
      {error ? (
        <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </>
  );
}

function ReviewMode({
  items,
  left,
  busy,
  onChange,
  onSave,
}: {
  items: AiItem[];
  left: number | null;
  busy: boolean;
  onChange: (items: AiItem[]) => void;
  onSave: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const total = items.reduce((a, it) => a + portion(it, it.grams).kcal, 0);
  return (
    <>
      <View style={[styles.badgeRow, { backgroundColor: theme.surface2 }]}>
        <Ionicons name="sparkles-outline" size={18} color={theme.accentText} />
        <Text variant="caption" tone="ink2" style={styles.flex}>
          <Text variant="caption" tone="accentText">
            {t('nutrition.ai.estimate')}
          </Text>
          {' · '}
          {t('nutrition.ai.check')}
        </Text>
      </View>
      {items.map((it, i) => (
        <ReviewItem
          key={`${i}-${it.name}`}
          item={it}
          onChange={(next) => onChange(items.map((x, j) => (j === i ? next : x)))}
          onRemove={() => onChange(items.filter((_, j) => j !== i))}
        />
      ))}
      <Text variant="bodyStrong">{t('nutrition.kcal', { n: Math.round(total) })}</Text>
      <Button label={t('nutrition.ai.addAll')} disabled={!items.length || items.some((x) => !(x.grams > 0))} loading={busy} onPress={onSave} />
      {left !== null ? (
        <Text variant="caption" tone="ink2">
          {t('nutrition.ai.left', { count: left })}
        </Text>
      ) : null}
    </>
  );
}

function ReviewItem({ item, onChange, onRemove }: { item: AiItem; onChange: (it: AiItem) => void; onRemove: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [text, setText] = useState(fmt(item.grams));
  const v = portion(item, item.grams);
  return (
    <View style={[styles.review, { borderColor: theme.line }]}>
      <View style={styles.reviewHead}>
        <Text variant="bodyStrong" style={styles.flex} numberOfLines={2}>
          {item.name}
        </Text>
        <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('nutrition.ai.remove')}>
          <Ionicons name="close-circle-outline" size={22} color={theme.ink2} />
        </Pressable>
      </View>
      <View style={styles.reviewRow}>
        <View style={styles.gramsBox}>
          <TextField
            label={t('nutrition.quantity')}
            value={text}
            onChangeText={(s) => {
              const clean = s.replace(/[^0-9.,]/g, '').slice(0, 5);
              setText(clean);
              const g = parseNum(clean);
              onChange({ ...item, grams: Number.isFinite(g) && g > 0 ? Math.min(2000, g) : 0 });
            }}
            keyboardType="decimal-pad"
            inputMode="decimal"
          />
        </View>
        <Text variant="label" tone="ink2" style={styles.flex}>
          {t('nutrition.kcal', { n: Math.round(v.kcal) })}
          {'\n'}
          {t('nutrition.macroShort', { p: fmt(v.protein), c: fmt(v.carbs), f: fmt(v.fat) })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  body: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 32 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  methods: { flexDirection: 'row', gap: Spacing.two },
  method: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 6, borderRadius: Radius.md, minHeight: 84 },
  list: { gap: 2 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  gap1: { gap: 4 },
  row2: { flexDirection: 'row', gap: Spacing.two },
  privacy: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: Radius.md, alignItems: 'flex-start' },
  busy: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 56 },
  badgeRow: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: Radius.md, alignItems: 'flex-start' },
  review: { borderWidth: 1, borderRadius: Radius.md, padding: 12, gap: 8 },
  reviewHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  reviewRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three },
  gramsBox: { width: 120 },
});
