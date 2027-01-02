import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RecipeFigure } from '@/components/nutrition/recipe-art';
import { Text } from '@/components/ui/text';
import { BASE_URL } from '@/constants/base-url';
import { MEAL_PHOTOS } from '@/constants/meal-photos';
import type { CatalogRecipe } from '@/constants/meal-recipes';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Servies par le site (public/recipes). Sur mobile, depuis djym.app. */
const BASE = Platform.OS === 'web' ? `${BASE_URL}/recipes/` : 'https://djym.app/app/recipes/';

/** Vignette d'une recette : sa photo, ou le dessin s'il n'y en a pas (ou si elle ne charge pas). */
export function RecipeThumb({ recipe, size }: { recipe: CatalogRecipe; size: number }) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  if (!MEAL_PHOTOS[recipe.id] || failed)
    return (
      <View style={[styles.center, { width: size, height: size }]}>
        <RecipeFigure name={recipe.art} size={size - 8} />
      </View>
    );
  return (
    <Image
      source={{ uri: `${BASE}${recipe.id}-s.webp` }}
      contentFit="cover"
      onError={() => setFailed(true)}
      accessible={false}
      accessibilityLabel=""
      style={{ width: size, height: size, borderRadius: Radius.sm, backgroundColor: theme.surface2 }}
    />
  );
}

/** Grande photo en haut d'une recette, avec son auteur et sa licence. `null` s'il n'y en a pas. */
export function RecipePhoto({ recipe, onError }: { recipe: CatalogRecipe; onError: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const photo = MEAL_PHOTOS[recipe.id];
  if (!photo) return null;
  return (
    <View style={styles.block}>
      <Image
        source={{ uri: `${BASE}${recipe.id}.webp` }}
        contentFit="cover"
        onError={onError}
        accessible={false}
        accessibilityLabel=""
        style={[styles.photo, { backgroundColor: theme.surface2 }]}
      />
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(photo.page)} hitSlop={12}>
        <Text variant="caption" tone="ink2">
          {t('nutrition.catalog.photo', { by: photo.by, license: photo.license })}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  block: { gap: 6 },
  photo: { width: '100%', aspectRatio: 3 / 2, borderRadius: Radius.lg },
});
