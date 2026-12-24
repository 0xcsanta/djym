import Ionicons from '@expo/vector-icons/Ionicons';
import { createElement, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AlwaysDark } from '@/components/ui/always-dark';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadBarcodeReader, readBarcode } from '@/lib/barcode';

export type CameraError = 'denied' | 'unavailable' | 'load';

type TorchTrack = Pick<MediaStreamTrack, 'stop'> & {
  getCapabilities?: () => { torch?: boolean };
  applyConstraints: (c: { advanced: { torch: boolean }[] }) => Promise<void>;
};

const EVERY_MS = 140;
const MAX_WIDTH = 1000;

/**
 * Caméra en direct qui cherche un code-barres (web). Rien n'est enregistré ni envoyé :
 * chaque image est lue en mémoire, puis remplacée par la suivante.
 */
type Props = { onFound: (code: string) => void; onError: (e: CameraError) => void };

export function BarcodeCamera(props: Props) {
  return (
    <AlwaysDark>
      <Camera {...props} />
    </AlwaysDark>
  );
}

function Camera({ onFound, onError }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const video = useRef<HTMLVideoElement | null>(null);
  const track = useRef<TorchTrack | null>(null);
  const [ready, setReady] = useState(false);
  const [torch, setTorch] = useState<'none' | 'off' | 'on'>('none');
  const handlers = useRef({ onFound, onError });
  useEffect(() => {
    handlers.current = { onFound, onError };
  });

  useEffect(() => {
    let alive = true;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let last: string | null = null;

    const tick = async () => {
      const el = video.current;
      if (!alive) return;
      if (el && ctx && el.videoWidth > 0) {
        // bande centrale de l'image, celle qu'on voit à l'écran
        const w = el.videoWidth;
        const h = Math.min(el.videoHeight, Math.round(w * 0.75));
        const scale = Math.min(1, MAX_WIDTH / w);
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        ctx.drawImage(el, 0, (el.videoHeight - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
        const code = await readBarcode(ctx.getImageData(0, 0, canvas.width, canvas.height)).catch(() => null);
        if (!alive) return;
        // le même numéro deux fois de suite : évite une mauvaise lecture sur une image floue
        if (code && code === last) {
          alive = false;
          handlers.current.onFound(code);
          return;
        }
        if (code) last = code;
      }
      timer = setTimeout(tick, EVERY_MS);
    };

    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) return handlers.current.onError('unavailable');
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        });
      } catch (e) {
        if (alive) handlers.current.onError((e as DOMException)?.name === 'NotAllowedError' ? 'denied' : 'unavailable');
        return;
      }
      // fiche fermée pendant la demande d'autorisation : on éteint la caméra tout de suite
      if (!alive || !video.current) return stream.getTracks().forEach((x) => x.stop());
      track.current = stream.getVideoTracks()[0] as TorchTrack;
      video.current.srcObject = stream;
      await video.current.play().catch(() => undefined);
      try {
        await loadBarcodeReader();
      } catch {
        if (alive) handlers.current.onError('load');
        return;
      }
      if (!alive) return;
      setReady(true);
      if (track.current.getCapabilities?.().torch) setTorch('off');
      void tick();
    })();

    return () => {
      alive = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((x) => x.stop());
    };
  }, []);

  const toggleTorch = async () => {
    const on = torch !== 'on';
    await track.current?.applyConstraints({ advanced: [{ torch: on }] }).then(
      () => setTorch(on ? 'on' : 'off'),
      () => setTorch('none'),
    );
  };

  return (
    <View style={styles.wrap}>
      <View style={[styles.frame, { backgroundColor: theme.surface2 }]} accessibilityLabel={t('nutrition.scan.aim')}>
        {createElement('video', {
          ref: video,
          muted: true,
          playsInline: true,
          autoPlay: true,
          style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' },
        })}
        {ready ? (
          <View pointerEvents="none" style={[styles.target, { borderColor: theme.primary }]} />
        ) : (
          <ActivityIndicator color={theme.ink} />
        )}
        {torch !== 'none' ? (
          <Pressable
            onPress={toggleTorch}
            accessibilityRole="button"
            aria-pressed={torch === 'on'}
            accessibilityLabel={t('nutrition.scan.torch')}
            style={[styles.torch, { backgroundColor: torch === 'on' ? theme.primary : theme.bg }]}>
            <Ionicons name={torch === 'on' ? 'flash' : 'flash-outline'} size={20} color={torch === 'on' ? theme.onPrimary : theme.ink} />
          </Pressable>
        ) : null}
      </View>
      <Text variant="caption" tone="ink2" style={styles.center}>
        {t('nutrition.scan.aim')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  center: { textAlign: 'center' },
  frame: { width: '100%', aspectRatio: 4 / 3, borderRadius: Radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  target: { width: '78%', height: '42%', borderWidth: 3, borderRadius: Radius.md },
  torch: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: TouchTarget,
    height: TouchTarget,
    borderRadius: TouchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
