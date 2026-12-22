import Svg, { Circle, Line } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import type { Level, MorphoProfile, PhotoTrait } from '@/lib/morpho-rules';

const HEIGHT = 210;
const WIDTH = 170;
const TOP = 46;

/** Facteur de longueur dessiné : volontairement exagéré, pour qu'on voie la différence. */
const stretch = (level: Level | undefined, amount: number) => (level === 'high' ? 1 + amount : level === 'low' ? 1 - amount : 1);

type Segment = { trait: PhotoTrait | null; from: [number, number]; to: [number, number] };

function segments(p: MorphoProfile): Segment[] {
  // longueurs de base, puis remises à l'échelle pour que la silhouette garde la même hauteur
  const raw = {
    trunk: 56 * stretch(p.torso, 0.12),
    thigh: 44 * stretch(p.femurs, 0.14),
    shank: 44 * stretch(p.femurs, 0.14) * stretch(p.tibias, 0.12),
  };
  const fit = (HEIGHT - TOP - 10) / (raw.trunk + raw.thigh + raw.shank);
  const hipY = TOP + raw.trunk * fit;
  const kneeY = hipY + raw.thigh * fit;
  const ankleY = kneeY + raw.shank * fit;
  const arm = 78 * stretch(p.arms, 0.12);
  const upper = arm * (1 - 0.44 * stretch(p.forearms, 0.14));
  const shoulder = 24 * stretch(p.clavicles, 0.2);
  const cx = WIDTH / 2;
  // bras écartés d'environ 18° du corps
  const sin = Math.sin(0.32);
  const cos = Math.cos(0.32);

  const side = (s: 1 | -1): Segment[] => {
    const at = (length: number): [number, number] => [cx + s * (shoulder + sin * length), TOP + cos * length];
    return [
      { trait: 'arms', from: at(0), to: at(upper) },
      { trait: p.forearms && p.forearms !== 'mid' ? 'forearms' : 'arms', from: at(upper), to: at(arm) },
      { trait: 'femurs', from: [cx + s * 11, hipY], to: [cx + s * 15, kneeY] },
      { trait: 'tibias', from: [cx + s * 15, kneeY], to: [cx + s * 18, ankleY] },
    ];
  };
  return [
    { trait: 'torso', from: [cx, TOP], to: [cx, hipY] },
    { trait: null, from: [cx - 11, hipY], to: [cx + 11, hipY] },
    ...side(-1),
    ...side(1),
    { trait: 'clavicles', from: [cx - shoulder, TOP], to: [cx + shoulder, TOP] },
  ];
}

/**
 * Silhouette dessinée d'après le profil : les segments courts ou longs sont en couleur.
 * Sans profil (écran de consignes), elle montre la pose à prendre.
 */
export function BodyFigure({ profile = {}, label }: { profile?: MorphoProfile; label: string }) {
  const theme = useTheme();
  const color = (trait: PhotoTrait | null) => (trait && profile[trait] && profile[trait] !== 'mid' ? theme.primary : theme.ink2);
  return (
    <Svg width={WIDTH} height={HEIGHT} accessibilityRole="image" accessibilityLabel={label}>
      <Circle cx={WIDTH / 2} cy={20} r={13} fill="none" stroke={theme.ink2} strokeWidth={5} />
      {segments(profile).map(({ trait, from, to }, i) => (
        <Line key={i} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color(trait)} strokeWidth={7} strokeLinecap="round" />
      ))}
    </Svg>
  );
}
