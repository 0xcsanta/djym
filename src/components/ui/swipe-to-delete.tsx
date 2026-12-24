import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Spring } from '@/components/ui/motion';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, PagePadding, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePrefs, type DeleteKind } from '@/lib/prefs';

/** largeur du bouton rouge quand la ligne reste ouverte */
const OPEN = 104;
/** part de la largeur à glisser pour supprimer d'un seul geste */
const FULL = 0.55;
const FLICK = -600;
/** en dessous de cette hauteur, l'icône passe à côté du mot */
const LOW = 64;

/** Une seule ligne ouverte à la fois dans toute l'app. */
let opened: { row: string; close: () => void } | null = null;
function takeOver(row: string, close: () => void) {
  if (opened && opened.row !== row) opened.close();
  opened = { row, close };
}
function release(row: string) {
  if (opened?.row === row) opened = null;
}

/** À la souris, relâcher après un glissé compte comme un clic sur la ligne : on l'ignore. */
const stopClick = (e: Event) => {
  e.stopPropagation();
  e.preventDefault();
};
const ignoreClicks = (on: boolean) => {
  if (Platform.OS !== 'web') return;
  if (on) window.addEventListener('click', stopClick, true);
  else setTimeout(() => window.removeEventListener('click', stopClick, true), 30);
};

/** `false` : échec (réseau). Un texte : la raison précise. Sinon c'est supprimé. */
type Outcome = boolean | string | void;

type Props = {
  kind: DeleteKind;
  /** ce qu'on supprime, repris dans la question */
  name: string;
  onDelete: () => Outcome | Promise<Outcome>;
  disabled?: boolean;
  /** arrondi de la ligne, pour que le rouge suive la même forme */
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Glisser vers la gauche : un peu, un bouton rouge « Supprimer » reste affiché ; presque jusqu'au bout, on supprime.
 * Une question précède, sauf si on a coché « Ne plus afficher ce message » pour ce genre de chose.
 * Une ligne peut en contenir d'autres (séries dans un exercice) : c'est la plus petite, sous le doigt, qui glisse.
 */
export function SwipeToDelete({ kind, name, onDelete, disabled, radius = 0, style, children }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const x = useSharedValue(0);
  const from = useSharedValue(0);
  const width = useSharedValue(0);
  /** la ligne a bougé : le rouge est dessiné, et le contenu ne se touche plus */
  const [live, setLive] = useState(false);
  const [low, setLow] = useState(false);
  const [asking, setAsking] = useState(false);
  const [mute, setMute] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const me = useId();

  const close = () => {
    release(me);
    x.set(
      withTiming(0, { duration: 200 }, (done) => {
        if (done) runOnJS(setLive)(false);
      }),
    );
  };
  const begin = () => {
    takeOver(me, close);
    ignoreClicks(true);
    setLive(true);
  };
  // ligne partie de l'écran : elle ne doit plus être refermée par la suivante, ni bloquer les clics si elle disparaît en plein glissé
  useEffect(
    () => () => {
      release(me);
      ignoreClicks(false);
    },
    [me],
  );

  const run = async () => {
    setBusy(true);
    setError(null);
    const res = await onDelete();
    setBusy(false);
    if (res === false || typeof res === 'string') {
      setError(res || t('swipe.failed'));
      setAsking(true);
      return;
    }
    setAsking(false);
    close();
  };
  const ask = () => {
    setMute(false);
    setError(null);
    if (usePrefs.getState().skipDelete[kind]) void run();
    else setAsking(true);
  };
  const confirm = () => {
    if (mute) usePrefs.getState().muteDelete(kind);
    void run();
  };
  const cancel = () => {
    setAsking(false);
    close();
  };
  const leave = () =>
    x.set(
      withTiming(-width.get(), { duration: 180 }, (done) => {
        if (done) runOnJS(ask)();
      }),
    );

  const pan = Gesture.Pan()
    .enabled(!disabled && !asking && !busy)
    .activeOffsetX(live ? [-12, 12] : [-12, 10000])
    .failOffsetY([-12, 12])
    .onStart(() => {
      from.set(x.get());
      runOnJS(begin)();
    })
    .onUpdate((e) => x.set(Math.min(0, from.get() + e.translationX)))
    .onEnd((e, ok) => {
      runOnJS(ignoreClicks)(false);
      if (ok && x.get() < -width.get() * FULL) runOnJS(leave)();
      else if (ok && e.velocityX < 300 && (x.get() < -OPEN / 2 || e.velocityX < FLICK)) x.set(withSpring(-OPEN, Spring.soft));
      else runOnJS(close)();
    });

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  // le rouge suit exactement le bord de la ligne : rien à cacher derrière elle
  const follow = useAnimatedStyle(() => ({ transform: [{ translateX: width.get() + x.get() }] }));
  // passé le seuil, le libellé grossit : relâcher supprime
  const armed = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(width.get() > 0 && x.get() < -width.get() * FULL ? 1.18 : 1, Spring.snappy) }],
  }));

  return (
    <View
      onLayout={(e) => {
        width.set(e.nativeEvent.layout.width);
        setLow(e.nativeEvent.layout.height < LOW);
      }}
      style={[style, live && { overflow: 'hidden', borderRadius: radius }]}>
      <GestureDetector gesture={pan} touchAction="pan-y" userSelect="auto">
        <Animated.View style={slide}>
          {children}
          {live ? <Pressable onPress={close} accessibilityLabel={t('common.close')} style={StyleSheet.absoluteFill} /> : null}
        </Animated.View>
      </GestureDetector>
      {live ? (
        <Animated.View style={[styles.red, { backgroundColor: theme.danger }, follow]}>
          <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel={`${t('swipe.delete')}, ${name}`} style={styles.button}>
            <Animated.View style={[styles.label, low && styles.labelLow, armed]}>
              <Ionicons name="trash" size={low ? 16 : 20} color={theme.bg} />
              <Text variant="label" numberOfLines={1} style={{ color: theme.bg, fontFamily: Fonts.bold }}>
                {t('swipe.delete')}
              </Text>
            </Animated.View>
          </Pressable>
        </Animated.View>
      ) : null}

      {live ? (
        <Sheet visible={asking} onClose={busy ? () => {} : cancel} title={t('swipe.title', { name })}>
          <View style={styles.sheet}>
            <Text tone="ink2">
              {t(`swipe.body.${kind}`)} {t('swipe.sure')}
            </Text>
            <Checkbox checked={mute} onChange={setMute} accessibilityLabel={t('swipe.mute')}>
              <Pressable onPress={() => setMute((v) => !v)} accessible={false} style={styles.mute}>
                <Text>{t('swipe.mute')}</Text>
              </Pressable>
            </Checkbox>
            {error ? (
              <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
            <View>
              <Button variant="danger" label={t('swipe.delete')} loading={busy} onPress={confirm} />
              <Button variant="ghost" label={t('workout.cancel')} disabled={busy} onPress={cancel} />
            </View>
          </View>
        </Sheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  red: { ...StyleSheet.absoluteFill },
  button: { flex: 1, justifyContent: 'center' },
  label: { width: OPEN, alignItems: 'center', gap: 2 },
  labelLow: { flexDirection: 'row', justifyContent: 'center', gap: 5 },
  sheet: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingTop: Spacing.one },
  mute: { minHeight: 28, justifyContent: 'center' },
});
