import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { url: string | null; name: string; size?: number; ring?: boolean };

/** Photo de profil ronde ; sans photo, l'initiale sur la couleur d'accent. */
export function Avatar({ url, name, size = 44, ring }: Props) {
  const theme = useTheme();
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: url ? theme.surface2 : theme.primary,
          borderColor: ring ? theme.primary : theme.glassEdge,
          borderWidth: ring ? 2 : 1,
        },
        ring ? { boxShadow: `0 0 24px ${theme.glow}` } : null,
      ]}>
      {url ? (
        <Image
          source={{ uri: url }}
          style={{ width: size - (ring ? 4 : 2), height: size - (ring ? 4 : 2), borderRadius: size / 2 }}
          contentFit="cover"
          transition={150}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text style={{ color: theme.onPrimary, fontFamily: Fonts.display, fontSize: size * 0.42, lineHeight: size * 0.5 }}>
          {initial}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
