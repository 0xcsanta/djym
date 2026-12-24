import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BodyMap2D } from '@/components/body3d/body-map-2d';
import type { BodyModelProps } from '@/components/body3d/body-model';
import { Segmented } from '@/components/ui/segmented';
import { useIsLight, useTheme } from '@/hooks/use-theme';
import type { BodyScene } from '@/lib/body-scene';

const SIDES = ['front', 'back'] as const;

/** Le mannequin en 3D : on le fait tourner au doigt, on touche un muscle pour savoir combien il a travaillé. */
export function BodyModel({ heat, mode = 'heat', female, selected, onSelect, height, label, onScene }: BodyModelProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const light = useIsLight();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pick = useRef(onSelect);
  const [scene, setScene] = useState<BodyScene | null>(null);
  const [failed, setFailed] = useState(false);
  const [side, setSide] = useState<(typeof SIDES)[number]>('front');

  useEffect(() => {
    pick.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let alive = true;
    let made: BodyScene | null = null;
    void import('@/lib/body-scene')
      .then((m) =>
        canvas.current && alive
          ? m.createBodyScene({ canvas: canvas.current, female, mode, light, onPick: (z) => pick.current(z), onSide: setSide })
          : null,
      )
      .then((s) => {
        if (!alive) return s?.dispose();
        made = s;
        setScene(s);
      })
      // pas de 3D sur cet appareil, ou fichier pas encore téléchargé et pas de réseau
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      made?.dispose();
      setScene(null);
    };
  }, [female, mode, light]);

  useEffect(() => {
    onScene?.(scene);
    return () => onScene?.(null);
  }, [scene, onScene]);
  useEffect(() => scene?.setHeat(heat), [scene, heat]);
  useEffect(() => scene?.setSelected(selected), [scene, selected]);

  if (failed) return <BodyMap2D heat={heat} mode={mode} height={height} label={label} />;
  return (
    <View>
      <View style={{ height }}>
        <canvas
          key={`${mode}${female ? 'f' : 'm'}${light ? 'l' : 'd'}`}
          ref={canvas}
          role="img"
          aria-label={label}
          style={{ width: '100%', height: '100%', display: 'block', touchAction: 'pan-y', cursor: 'grab' }}
        />
        {scene ? null : (
          <View style={styles.wait} pointerEvents="none">
            <ActivityIndicator color={theme.ink2} />
          </View>
        )}
      </View>
      <Segmented
        items={SIDES.map((s) => ({ key: s, label: t(`progress.body.${s}`) }))}
        value={side}
        onChange={(s) => {
          setSide(s);
          scene?.turnTo(s === 'front' ? 0 : Math.PI);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wait: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
