import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { CoachScreen } from '@/components/coach/coach-screen';
import { RecipeThumb } from '@/components/nutrition/recipe-photo';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { SearchField } from '@/components/ui/search-field';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { appLang, catalog, CATALOG_FILTERS, cookTime, findRecipes, type CatalogFilter } from '@/lib/meal-catalog';
import { useFavorites } from '@/lib/meal-plan';

const TABS = ['all', 'breakfast', 'main', 'snack'] as const;
type Tab = (typeof TABS)[number];
const STEP = 30;

/** Catalogue de recettes simples, à poser ensuite sur les jours de la semaine. `day` : jour depuis lequel on est venu. */
export default function MealsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const { day } = useLocalSearchParams<{ day?: string }>();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [filters, setFilters] = useState<CatalogFilter[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [shown, setShown] = useState(STEP);
  const favorites = useFavorites(useAuth().session?.user.id);
  const matching = findRecipes(catalog(appLang(i18n.language)), query, tab, filters);
  const found = onlyFavorites ? matching.filter((e) => favorites.includes(e.id)) : matching;

  const change = (fn: () => void) => {
    fn();
    setShown(STEP);
  };

  return (
    <CoachScreen title={t('nutrition.catalog.title')} fallback="/meal-plan">
      <SearchField value={query} onChangeText={(v) => change(() => setQuery(v.slice(0, 60)))} placeholder={t('nutrition.catalog.search')} />
      <View style={styles.choices}>
        <TextTabs
          items={TABS.map((key) => ({ key, label: t(`nutrition.catalog.tabs.${key}`) }))}
          value={tab}
          onChange={(k) => change(() => setTab(k))}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filterRow}>
          <Choice
            role="checkbox"
            label={t('nutrition.catalog.favorites')}
            selected={onlyFavorites}
            onPress={() => change(() => setOnlyFavorites((on) => !on))}
          />
          {CATALOG_FILTERS.map((f) => (
            <Choice
              key={f}
              role="checkbox"
              label={t(`nutrition.catalog.filters.${f}`)}
              selected={filters.includes(f)}
              onPress={() => change(() => setFilters((all) => (all.includes(f) ? all.filter((x) => x !== f) : [...all, f])))}
            />
          ))}
        </ScrollView>
      </View>

      {found.length ? (
        <Rows card title={t('nutrition.catalog.count', { count: found.length })}>
          {found.slice(0, shown).map((e) => (
            <Row
              key={e.id}
              leading={<RecipeThumb recipe={e.recipe} size={56} />}
              label={e.name}
              hint={t('nutrition.catalog.row', { time: cookTime(t, e.recipe.min), p: Math.round(e.totals.protein) })}
              value={t('nutrition.kcal', { n: Math.round(e.totals.kcal) })}
              trailing={favorites.includes(e.id) ? <Ionicons name="heart" size={18} color={theme.accentText} accessibilityLabel={t('nutrition.catalog.isFavorite')} /> : undefined}
              onPress={() => router.push({ pathname: '/meal/[id]', params: day ? { id: e.id, day } : { id: e.id } })}
            />
          ))}
        </Rows>
      ) : (
        <>
          <Text tone="ink2">{t(onlyFavorites && !favorites.length ? 'nutrition.catalog.noFavorites' : 'nutrition.catalog.none')}</Text>
          <Button
            variant="secondary"
            label={t('nutrition.catalog.reset')}
            onPress={() =>
              change(() => {
                setQuery('');
                setTab('all');
                setFilters([]);
                setOnlyFavorites(false);
              })
            }
          />
        </>
      )}
      {found.length > shown ? (
        <Button variant="secondary" label={t('nutrition.catalog.more')} onPress={() => setShown((n) => n + STEP)} />
      ) : null}
    </CoachScreen>
  );
}

const styles = StyleSheet.create({
  choices: { gap: Spacing.one },
  // la rangée défile jusqu'au bord de l'écran
  filters: { marginHorizontal: -PagePadding, flexGrow: 0 },
  filterRow: { gap: Spacing.two, paddingHorizontal: PagePadding },
});
