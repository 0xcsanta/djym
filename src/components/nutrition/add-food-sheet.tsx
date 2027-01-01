import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BarcodeCamera, type CameraError } from '@/components/nutrition/barcode-camera';
import { LabelMode } from '@/components/nutrition/label-mode';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Row, Rows } from '@/components/ui/list';
import { IconButton } from '@/components/ui/page';
import { SearchField } from '@/components/ui/search-field';
import { Sheet } from '@/components/ui/sheet';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { canScanBarcode, scanBarcodePhoto } from '@/lib/barcode';
import { parseNum } from '@/lib/parse-num';
import type { NewPlanItem } from '@/lib/meal-plan';
import {
  analyzeMealPhoto,
  fetchOwnProduct,
  fetchProduct,
  isBarcode,
  MEALS,
  portion,
  readMealText,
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
  type TextItem,
  type TextResult,
} from '@/lib/nutrition';
import { recipePer100, useRecipes, useUserRecipes, type Ingredient, type Recipe } from '@/lib/recipes';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Ce qu'on est en train d'ajouter : un aliment avec ses valeurs pour 100 g. */
type Picked = Per100 & {
  name: string;
  grams: number;
  source: EntrySource;
  foodCode: number | null;
  barcode: string | null;
  note?: string;
  /** recette : poids du plat entier, pour proposer un quart, la moitié… */
  dishGrams?: number;
  recipeId?: string;
};

type Mode = 'search' | 'portion' | 'barcode' | 'label' | 'recipes' | 'text' | 'textReview' | 'manual' | 'photo' | 'review';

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

/** Même panneau pour composer une recette : l'aliment choisi va dans la recette, pas dans le journal. */
type IngredientProps = { userId: string; saveLabel: string; onClose: () => void; onIngredient: (it: Ingredient) => void };

/** Même panneau pour prévoir un repas : rien ne va dans le journal, on choisit juste le plat et la part. */
type PlanProps = {
  userId: string;
  title: string;
  onClose: () => void;
  onPlan: (item: Omit<NewPlanItem, 'day'>) => void;
  /** ouvre le catalogue de recettes */
  onCatalog: () => void;
};

const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** Ajouter un aliment au journal : recherche Ciqual, récents, code-barres, saisie manuelle ou photo (IA). */
export function AddFoodSheet(props: Props | IngredientProps | PlanProps) {
  const { userId, onClose } = props;
  const diary = 'day' in props ? props : null;
  const ingredient = 'onIngredient' in props;
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('en') ? 'en' : 'fr';
  const [mode, setMode] = useState<Mode>('search');
  // journal : le repas est celui qu'on a touché ; repas prévu : on le choisit avec la quantité
  const [meal, setMeal] = useState<Meal>(diary?.meal ?? 'lunch');
  const [picked, setPicked] = useState<Picked | null>(null);
  // d'où vient l'aliment choisi, pour y revenir avec « retour »
  const [from, setFrom] = useState<Mode>('search');
  // code-barres inconnu, dont on recopie le tableau nutritionnel
  const [unknownCode, setUnknownCode] = useState<string | null>(null);
  const [addedName, setAddedName] = useState<string | null>(null);
  // repas écrit en toutes lettres : gardé pour y revenir depuis la liste
  const [text, setText] = useState('');
  const [read, setRead] = useState<TextResult | null>(null);
  const [aiItems, setAiItems] = useState<AiItem[]>([]);
  const [aiLeft, setAiLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (entries: Omit<NewEntry, 'eatenOn' | 'meal'>[]) => {
    if (!diary) return;
    const { day, onNotice } = diary;
    setBusy(true);
    const res = await useNutrition.getState().add(
      userId,
      entries.map((e) => ({ ...e, eatenOn: day, meal })),
    );
    setBusy(false);
    if (res.ok) {
      onNotice(t('nutrition.saved'), false);
      onClose();
    } else {
      onNotice(t(res.error === 'limit' ? 'nutrition.limit' : res.error === 'consent' ? 'consent.required' : 'nutrition.offline'), true);
    }
  };

  const savePicked = (p: Picked) => {
    if ('onIngredient' in props) {
      props.onIngredient({ name: p.name, grams: p.grams, kcal: p.kcal, protein: p.protein, carbs: p.carbs, fat: p.fat });
      setAddedName(p.name);
      setMode('search');
      return;
    }
    if ('onPlan' in props) {
      const { grams, kcal, protein, carbs, fat, name } = p;
      props.onPlan({ recipeId: p.recipeId ?? null, food: p.recipeId ? null : { name, kcal, protein, carbs, fat }, meal, grams });
      return;
    }
    void save([{ name: p.name, grams: p.grams, ...portion(p, p.grams), source: p.source, foodCode: p.foodCode, barcode: p.barcode }]);
  };

  const pick = (p: Picked) => {
    setPicked(p);
    setFrom(mode);
    setMode('portion');
  };

  const openLabel = (code: string | null) => {
    setPicked(null);
    setUnknownCode(code);
    setMode('label');
  };

  const title =
    mode === 'barcode'
      ? t('nutrition.scan.title')
      : mode === 'manual' || mode === 'text' || mode === 'textReview'
        ? t(mode === 'manual' ? 'nutrition.manualSheet.title' : 'nutrition.text.title')
        : mode === 'label'
          ? t('nutrition.label.title')
          : mode === 'recipes'
            ? t('nutrition.recipes.title')
            : mode === 'photo' || mode === 'review'
              ? t('nutrition.ai.title')
              : mode === 'portion' && picked
                ? picked.name
                : diary
                  ? t(`nutrition.meals.${meal}`)
                  : 'title' in props
                    ? props.title
                    : t('nutrition.recipes.addIngredient');
  const before: Mode = mode === 'portion' ? from : mode === 'manual' || mode === 'textReview' ? 'text' : 'search';
  const back = mode === 'search' || mode === 'review' ? undefined : () => setMode(before);

  return (
    <Sheet visible onClose={onClose} title={title} onBack={back}>
      <View style={styles.body}>
        {mode === 'search' && addedName ? (
          <Text variant="label" tone="okText" accessibilityLiveRegion="polite">
            {t('nutrition.recipes.added', { name: addedName })}
          </Text>
        ) : null}

        {mode === 'search' ? (
          <SearchMode
            userId={userId}
            lang={lang}
            photo={!!diary}
            recipes={!ingredient}
            onCatalog={'onCatalog' in props ? props.onCatalog : undefined}
            onPick={pick}
            onMode={(m) => (m === 'label' ? openLabel(null) : setMode(m))}
          />
        ) : null}

        {mode === 'portion' && 'onPlan' in props ? (
          <Choices
            label={t('nutrition.meal')}
            items={MEALS.map((m) => ({ key: m, label: t(`nutrition.meals.${m}`) }))}
            selected={(m) => m === meal}
            onSelect={setMeal}
          />
        ) : null}

        {mode === 'portion' && picked ? (
          <PortionMode
            picked={picked}
            busy={busy}
            saveLabel={'saveLabel' in props ? props.saveLabel : t(diary ? 'nutrition.save' : 'nutrition.plan.add')}
            onChange={setPicked}
            onSave={() => savePicked(picked)}
          />
        ) : null}

        {mode === 'barcode' ? <BarcodeMode lang={lang} onPick={pick} onUnknown={openLabel} /> : null}

        {mode === 'label' ? (
          <LabelMode lang={lang} initial={picked} onDone={(v) => pick({ ...v, source: 'manual', foodCode: null, barcode: unknownCode })} />
        ) : null}

        {mode === 'recipes' ? <RecipesMode userId={userId} onPick={pick} onLeave={onClose} /> : null}

        {mode === 'text' ? (
          <TextMode
            lang={lang}
            text={text}
            onChange={setText}
            onRead={(res) => {
              setRead(res);
              setMode('textReview');
            }}
            onManual={() => setMode('manual')}
          />
        ) : null}

        {mode === 'textReview' && read ? (
          <TextReview
            lang={lang}
            read={read}
            busy={busy}
            onChange={(items) => setRead({ ...read, items })}
            onSave={() =>
              save(
                read.items.map((it) => ({
                  name: it.name,
                  grams: it.grams,
                  ...portion(it, it.grams),
                  source: 'ciqual' as const,
                  foodCode: it.code,
                  barcode: null,
                })),
              )
            }
          />
        ) : null}

        {mode === 'manual' ? (
          <ManualMode
            busy={busy}
            onSave={(name, v) => save([{ name, grams: null, ...v, source: 'manual', foodCode: null, barcode: null }])}
          />
        ) : null}

        {mode === 'photo' ? (
          <PhotoMode
            lang={lang}
            aiRemaining={diary?.aiRemaining ?? null}
            onResult={(res) => {
              if (res.ok) {
                setAiItems(res.items);
                setAiLeft(res.remaining);
                diary?.onAiUsed(res.remaining);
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

/** Une autre façon d'ajouter : dessin et mot, sans cadre. */
function Method({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.method, { opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={26} color={theme.accentText} />
      <Text variant="caption" style={styles.center}>
        {label}
      </Text>
    </Pressable>
  );
}

function SearchMode({
  userId,
  lang,
  photo,
  recipes,
  onCatalog,
  onPick,
  onMode,
}: {
  userId: string;
  lang: 'fr' | 'en';
  /** photo du repas : seulement pour le journal */
  photo: boolean;
  /** pas de recette dans une recette */
  recipes: boolean;
  onCatalog?: () => void;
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
      <SearchField value={query} onChangeText={(v) => setQuery(v.slice(0, 60))} placeholder={t('nutrition.search')} />

      {q.length < 2 ? (
        <>
          <View style={styles.methods}>
            {onCatalog ? <Method icon="book-outline" label={t('nutrition.catalog.title')} onPress={onCatalog} /> : null}
            {photo ? <Method icon="camera-outline" label={t('nutrition.photo')} onPress={() => onMode('photo')} /> : null}
            <Method icon="barcode-outline" label={t('nutrition.barcode')} onPress={() => onMode('barcode')} />
            {recipes ? <Method icon="restaurant-outline" label={t('nutrition.recipes.title')} onPress={() => onMode('recipes')} /> : null}
            <Method icon="create-outline" label={t('nutrition.manual')} onPress={() => onMode(photo ? 'text' : 'label')} />
          </View>
          {recent.length ? (
            <Rows title={t('nutrition.recent')}>
              {recent.map((r) => (
                <Row
                  key={r.key}
                  label={r.name}
                  hint={t('nutrition.grams', { n: fmt(r.grams) })}
                  value={t('nutrition.kcal', { n: Math.round(portion(r, r.grams).kcal) })}
                  trailing={<Ionicons name="add" size={22} color={theme.accentText} />}
                  onPress={() => onPick({ ...r })}
                />
              ))}
            </Rows>
          ) : null}
        </>
      ) : loading ? (
        <ActivityIndicator color={theme.ink2} />
      ) : offline ? (
        <Text tone="danger">{t('nutrition.offline')}</Text>
      ) : results && results.length === 0 ? (
        <Text tone="ink2">{t('nutrition.noResult')}</Text>
      ) : (
        <View style={styles.block}>
          <Rows>
            {results?.map((f) => (
              <Row
                key={f.code}
                label={name(f)}
                value={t('nutrition.kcal', { n: Math.round(f.kcal) })}
                trailing={<Ionicons name="add" size={22} color={theme.accentText} />}
                onPress={() => onPick({ ...f, name: name(f), grams: 100, source: 'ciqual', foodCode: f.code, barcode: null })}
              />
            ))}
          </Rows>
          <Text variant="caption" tone="ink2">
            {t('nutrition.valuesPer100')}
          </Text>
        </View>
      )}
    </>
  );
}

/** Mes recettes : toucher pour noter sa part, le crayon pour modifier. */
function RecipesMode({ userId, onPick, onLeave }: { userId: string; onPick: (p: Picked) => void; onLeave: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const recipes = useUserRecipes(userId).filter((r) => !r.shake);
  const [state, setState] = useState<'loading' | 'ok' | 'offline'>('loading');

  useEffect(() => {
    let alive = true;
    void useRecipes
      .getState()
      .load(userId)
      .then((ok) => alive && setState(ok ? 'ok' : 'offline'));
    return () => {
      alive = false;
    };
  }, [userId]);

  const open = (r: Recipe | null) => {
    onLeave();
    router.push(r ? `/recipe?id=${r.id}` : '/recipe');
  };

  return (
    <>
      {recipes.length ? (
        <Rows>
          {recipes.map((r) => {
            const p = recipePer100(r.items, r.cookedGrams);
            return (
              <SwipeToDelete
                key={r.id}
                kind="recipe"
                name={r.name}
                onDelete={async () => {
                  const ok = await useRecipes.getState().remove(r.id);
                  if (ok) useNutrition.getState().forget(r.name);
                  return ok;
                }}>
                <View style={styles.recipe}>
                  <View style={styles.flex}>
                    <Row
                      label={r.name}
                      hint={
                        p
                          ? t('nutrition.recipes.row', { kcal: Math.round(p.kcal), n: Math.round(r.cookedGrams) })
                          : t('nutrition.recipes.badWeight')
                      }
                      trailing={null}
                      onPress={() =>
                        p
                          ? onPick({
                              ...p,
                              name: r.name,
                              grams: Math.min(5000, Math.max(1, Math.round(r.cookedGrams / 4))),
                              source: 'manual',
                              foodCode: null,
                              barcode: null,
                              dishGrams: r.cookedGrams,
                              recipeId: r.id,
                            })
                          : open(r)
                      }
                    />
                  </View>
                  <IconButton
                    icon="pencil-outline"
                    size={20}
                    tone="ink2"
                    label={t('nutrition.recipes.edit', { name: r.name })}
                    onPress={() => open(r)}
                  />
                </View>
              </SwipeToDelete>
            );
          })}
        </Rows>
      ) : state === 'loading' ? (
        <ActivityIndicator color={theme.ink2} />
      ) : null}
      {state === 'offline' ? <Text tone="danger">{t('nutrition.offline')}</Text> : null}
      {state === 'ok' && !recipes.length ? <Text tone="ink2">{t('nutrition.recipes.empty')}</Text> : null}
      <Button label={t('nutrition.recipes.create')} variant={recipes.length ? 'secondary' : 'primary'} onPress={() => open(null)} />
    </>
  );
}

const PRESETS = [50, 100, 150, 200, 250];
/** Parts d'un plat fait maison, pour qui ne pèse pas son assiette. */
const PARTS = [
  { label: '1/4', of: 4 },
  { label: '1/3', of: 3 },
  { label: '1/2', of: 2 },
  { label: null, of: 1 },
];

function PortionMode({
  picked,
  busy,
  saveLabel,
  onChange,
  onSave,
}: {
  picked: Picked;
  busy: boolean;
  saveLabel: string;
  onChange: (p: Picked) => void;
  onSave: () => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(fmt(picked.grams));
  const grams = parseNum(text);
  const valid = Number.isFinite(grams) && grams > 0 && grams <= 5000;
  const v = portion(picked, valid ? grams : 0);
  // quantité de départ (portion de l'emballage, dernière fois), proposée en premier
  const [first] = useState(picked.grams);
  const dish = picked.dishGrams;
  const presets = dish
    ? PARTS.map((p) => ({
        g: Math.round(dish / p.of),
        label: p.label ? t('nutrition.recipes.part', { part: p.label }) : t('nutrition.recipes.whole'),
      })).filter((p) => p.g > 0 && p.g <= 5000)
    : (PRESETS.includes(first) ? PRESETS : [first, ...PRESETS]).map((g) => ({ g, label: t('nutrition.grams', { n: fmt(g) }) }));

  const set = (g: number) => {
    setText(fmt(g));
    onChange({ ...picked, grams: g });
  };

  return (
    <>
      <View style={styles.total}>
        <Text variant="display">{t('nutrition.kcal', { n: Math.round(v.kcal) })}</Text>
        <Text tone="ink2">{t('nutrition.macroShort', { p: fmt(v.protein), c: fmt(v.carbs), f: fmt(v.fat) })}</Text>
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
      <Choices
        items={presets.map(({ g, label }) => ({ key: String(g), label }))}
        selected={(g) => Number(g) === grams}
        onSelect={(g) => set(Number(g))}
      />
      {picked.note ? (
        <Text variant="caption" tone="ink2">
          {picked.note}
        </Text>
      ) : null}
      <Button label={saveLabel} disabled={!valid} loading={busy} onPress={onSave} />
    </>
  );
}

function BarcodeMode({ lang, onPick, onUnknown }: { lang: 'fr' | 'en'; onPick: (p: Picked) => void; onUnknown: (code: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unknown, setUnknown] = useState<string | null>(null);
  const [camera, setCamera] = useState(canScanBarcode);
  const [cameraError, setCameraError] = useState<CameraError | null>(null);

  const find = async (c: string) => {
    setError(null);
    setUnknown(null);
    setBusy(true);
    const res = await fetchProduct(c, lang);
    const own = res === 'none' ? await fetchOwnProduct(c) : null;
    setBusy(false);
    if (own) return onPick({ ...own, source: 'manual', foodCode: null, barcode: c, note: t('nutrition.label.own') });
    if (res === 'none') {
      setUnknown(c);
      return setError(t('nutrition.scan.notFound'));
    }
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
      <Button
        variant={unknown === code ? 'secondary' : 'primary'}
        label={t('nutrition.scan.find')}
        disabled={!isBarcode(code)}
        loading={busy}
        onPress={() => find(code)}
      />
      {unknown && unknown === code ? (
        <Button
          label={t('nutrition.label.open')}
          icon={<Ionicons name="reader-outline" size={20} color={theme.onPrimary} />}
          onPress={() => onUnknown(unknown)}
        />
      ) : null}
      <Text variant="caption" tone="ink2">
        {t('nutrition.scan.source')}
      </Text>
    </>
  );
}

/** « 1 banane, 1 steak de 300 g » : la personne écrit, l'app trouve les aliments et leurs calories. */
function TextMode({
  lang,
  text,
  onChange,
  onRead,
  onManual,
}: {
  lang: 'fr' | 'en';
  text: string;
  onChange: (s: string) => void;
  onRead: (r: TextResult) => void;
  onManual: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const read = async () => {
    setError(null);
    setBusy(true);
    const res = await readMealText(text, lang);
    setBusy(false);
    if (!res) return setError(t('nutrition.offline'));
    if (!res.items.length) return setError(t('nutrition.text.nothing'));
    onRead(res);
  };

  return (
    <>
      <TextField
        label={t('nutrition.text.label')}
        placeholder={t('nutrition.text.placeholder')}
        value={text}
        onChangeText={(s) => {
          setError(null);
          onChange(s.slice(0, 500));
        }}
        maxLength={500}
        multiline
        numberOfLines={4}
        style={styles.area}
        autoFocus
        error={error}
        hint={t('nutrition.text.hint')}
      />
      <Button label={t('nutrition.text.read')} disabled={!/\p{L}{2}/u.test(text)} loading={busy} onPress={read} />
      <Button variant="ghost" label={t('nutrition.text.manual')} onPress={onManual} />
    </>
  );
}

function TextReview({
  lang,
  read,
  busy,
  onChange,
  onSave,
}: {
  lang: 'fr' | 'en';
  read: TextResult;
  busy: boolean;
  onChange: (items: TextItem[]) => void;
  onSave: () => void;
}) {
  const { t } = useTranslation();
  const { items, unknown } = read;
  const nameOf = (f: Food) => (lang === 'en' ? f.nameEn || f.nameFr : f.nameFr);
  const total = items.reduce((a, it) => a + portion(it, it.grams).kcal, 0);
  return (
    <>
      <Text tone="ink2">{t('nutrition.text.check')}</Text>
      {unknown.length ? (
        <Text variant="label" tone="danger">
          {t('nutrition.text.unknown', { names: unknown.join(', ') })}
        </Text>
      ) : null}
      {items.map((it, i) => (
        <ReviewItem
          key={`${i}-${it.name}`}
          item={it}
          detail={nameOf(it)}
          doubt={it.doubt}
          options={it.options.map((f) => ({ key: String(f.code), label: nameOf(f), hint: t('nutrition.per100', { kcal: Math.round(f.kcal) }) }))}
          selected={String(it.code)}
          onOption={(code) => {
            const food = it.options.find((f) => String(f.code) === code);
            if (food) onChange(items.map((x, j) => (j === i ? { ...x, ...food, doubt: false } : x)));
          }}
          onChange={(next) => onChange(items.map((x, j) => (j === i ? { ...x, grams: next.grams, doubt: false } : x)))}
          onRemove={() => onChange(items.filter((_, j) => j !== i))}
        />
      ))}
      <Text variant="heading">{t('nutrition.kcal', { n: Math.round(total) })}</Text>
      <Button label={t('nutrition.save')} disabled={!items.length || items.some((x) => !(x.grams > 0))} loading={busy} onPress={onSave} />
      <Text variant="caption" tone="ink2">
        {t('nutrition.text.source')}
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
      <Text variant="caption" tone="ink2">
        {t('nutrition.ai.privacy')}
      </Text>
      {busy ? (
        <View style={styles.busy}>
          <ActivityIndicator color={theme.accentText} />
          <Text tone="ink2">{t('nutrition.ai.analyzing')}</Text>
        </View>
      ) : (
        <>
          <Button label={t('nutrition.ai.camera')} disabled={none} onPress={() => run('camera')} />
          <Button variant="secondary" label={t('nutrition.ai.library')} disabled={none} onPress={() => run('library')} />
        </>
      )}
      <Text variant="caption" tone={none ? 'danger' : 'ink2'}>
        {none ? t('nutrition.photoNone') : aiRemaining !== null ? t('nutrition.photoLeft', { count: aiRemaining }) : ''}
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
  const total = items.reduce((a, it) => a + portion(it, it.grams).kcal, 0);
  return (
    <>
      <Text tone="ink2">
        {t('nutrition.ai.estimate')} {t('nutrition.ai.check')}
      </Text>
      {items.map((it, i) => (
        <ReviewItem
          key={`${i}-${it.name}`}
          item={it}
          onChange={(next) => onChange(items.map((x, j) => (j === i ? next : x)))}
          onRemove={() => onChange(items.filter((_, j) => j !== i))}
        />
      ))}
      <Text variant="heading">{t('nutrition.kcal', { n: Math.round(total) })}</Text>
      <Button
        label={t('nutrition.ai.addAll')}
        disabled={!items.length || items.some((x) => !(x.grams > 0))}
        loading={busy}
        onPress={onSave}
      />
      {left !== null ? (
        <Text variant="caption" tone="ink2">
          {t('nutrition.ai.left', { count: left })}
        </Text>
      ) : null}
    </>
  );
}

type Reviewed = Per100 & { name: string; grams: number };

function ReviewItem<T extends Reviewed>({
  item,
  detail,
  doubt,
  options = [],
  selected,
  onOption,
  onChange,
  onRemove,
}: {
  item: T;
  /** aliment de la table qui donne les valeurs */
  detail?: string;
  /** poids ou aliment incertain */
  doubt?: boolean;
  /** autres aliments possibles, l'actuel compris */
  options?: { key: string; label: string; hint: string }[];
  selected?: string;
  onOption?: (key: string) => void;
  onChange: (it: T) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [choosing, setChoosing] = useState(false);
  const [text, setText] = useState(fmt(item.grams));
  const v = portion(item, item.grams);
  return (
    <View style={[styles.review, { borderTopColor: theme.line }]}>
      <View style={styles.reviewHead}>
        <Text variant="bodyStrong" style={styles.flex} numberOfLines={2}>
          {item.name}
        </Text>
        <IconButton icon="close" size={22} tone="ink2" label={t('nutrition.ai.remove')} onPress={onRemove} />
      </View>
      {detail ? (
        <Pressable
          onPress={() => setChoosing(!choosing)}
          disabled={options.length < 2}
          accessibilityRole="button"
          aria-expanded={choosing}
          style={({ pressed }) => [styles.detail, pressed && { opacity: 0.6 }]}>
          <Text variant="label" tone="ink2" style={styles.flex}>
            {detail}
          </Text>
          {options.length > 1 ? (
            <Text variant="label" tone="accentText">
              {t('nutrition.text.change')}
            </Text>
          ) : null}
        </Pressable>
      ) : null}
      {choosing ? (
        <Rows>
          {options.map((o) => (
            <Row
              key={o.key}
              label={o.label}
              hint={o.hint}
              trailing={o.key === selected ? <Ionicons name="checkmark" size={22} color={theme.accentText} /> : null}
              onPress={() => {
                setChoosing(false);
                onOption?.(o.key);
              }}
            />
          ))}
        </Rows>
      ) : null}
      {doubt ? (
        <Text variant="label" tone="danger">
          {t('nutrition.text.doubt')}
        </Text>
      ) : null}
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
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingTop: Spacing.one, paddingBottom: Spacing.two },
  block: { gap: Spacing.two },
  recipe: { flexDirection: 'row', alignItems: 'center' },
  methods: { flexDirection: 'row', justifyContent: 'space-between' },
  method: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: Spacing.two, minHeight: 64 },
  total: { gap: 2 },
  row2: { flexDirection: 'row', gap: Spacing.two },
  busy: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 56 },
  review: { borderTopWidth: 1, paddingTop: Spacing.two, gap: Spacing.two },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three },
  gramsBox: { width: 120 },
  area: { minHeight: 104, textAlignVertical: 'top' },
  detail: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44, marginTop: -Spacing.two },
});
