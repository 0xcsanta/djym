import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { BODY_BACK, BODY_FRONT } from '@/constants/body-map';
import { useTheme } from '@/hooks/use-theme';

type Side = 'front' | 'back';
/** Partie du dessin à montrer : coin haut gauche et côté du carré. */
type Crop = [x: number, y: number, size: number];
type View = { side: Side; parts: string[]; crop: Crop; /** ne colorer que le bord extérieur, ou le reste */ band?: 'outer' | 'inner' };

// milieu du corps : x = 364 de face, x = 1084 de dos
const TORSO_FRONT: Crop = [184, 232, 360];
const TORSO_BACK: Crop = [904, 250, 360];
const SHOULDERS: View = { side: 'front', parts: ['deltoids'], crop: TORSO_FRONT };

/** Muscles de la bibliothèque et zones d'entraînement, avec les morceaux du dessin à colorer. */
const VIEWS: Record<string, View> = {
  chest: { side: 'front', parts: ['chest'], crop: TORSO_FRONT },
  back: { side: 'back', parts: ['upper-back', 'trapezius'], crop: TORSO_BACK },
  lats: { side: 'back', parts: ['upper-back.1'], crop: TORSO_BACK },
  traps: { side: 'back', parts: ['trapezius'], crop: TORSO_BACK },
  lower_back: { side: 'back', parts: ['lower-back'], crop: [904, 330, 360] },
  shoulders: SHOULDERS,
  front_shoulder: { ...SHOULDERS, band: 'inner' },
  side_shoulder: { ...SHOULDERS, band: 'outer' },
  rear_shoulder: { side: 'back', parts: ['deltoids'], crop: TORSO_BACK },
  biceps: { side: 'front', parts: ['biceps'], crop: TORSO_FRONT },
  triceps: { side: 'back', parts: ['triceps'], crop: TORSO_BACK },
  forearms: { side: 'front', parts: ['forearm'], crop: [114, 262, 500] },
  abs: { side: 'front', parts: ['abs', 'obliques'], crop: [184, 370, 360] },
  neck: { side: 'front', parts: ['neck'], crop: [224, 110, 280] },
  quadriceps: { side: 'front', parts: ['quadriceps'], crop: [184, 620, 360] },
  adductors: { side: 'front', parts: ['adductors'], crop: [184, 600, 360] },
  hamstrings: { side: 'back', parts: ['hamstring.1', 'hamstring.2', 'hamstring.3'], crop: [904, 700, 340] },
  glutes: { side: 'back', parts: ['gluteal.1'], crop: [904, 540, 360] },
  abductors: { side: 'back', parts: ['gluteal.0', 'hamstring.0'], crop: [904, 580, 360] },
  calves: { side: 'back', parts: ['calves'], crop: [904, 950, 360] },
  full_body: { side: 'front', parts: [''], crop: [-296, 80, 1320] },
};

/** Tracés à colorer et le reste du corps, réunis en deux chemins : un seul calcul par muscle. */
const cache = new Map<string, { on: string; off: string }>();
function paths(muscle: string, v: View) {
  const known = cache.get(muscle);
  if (known) return known;
  const all = Object.entries(v.side === 'front' ? BODY_FRONT : BODY_BACK);
  const lit = (key: string) => v.parts.some((p) => !p || key === p || key.startsWith(`${p}.`));
  const res = {
    on: all.filter(([k]) => lit(k)).map(([, d]) => d).join(''),
    off: all.filter(([k]) => !lit(k)).map(([, d]) => d).join(''),
  };
  cache.set(muscle, res);
  return res;
}

const HEART = 'M50 84C22 64 12 50 12 34C12 21 21 13 32 13C40 13 46 17 50 24C54 17 60 13 68 13C79 13 88 21 88 34C88 50 78 64 50 84Z';

/** Le muscle en couleur sur une silhouette grise. Décoratif : le nom est toujours écrit à côté. */
export function MuscleFigure({ muscle, size }: { muscle: string; size: number }) {
  const theme = useTheme();
  const v = VIEWS[muscle];
  if (!v)
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {muscle === 'cardio' ? (
          <>
            <Path d={HEART} fill={theme.ghost} />
            <Path d="M4 48H32L40 32L52 64L60 48H96" fill="none" stroke={theme.primary} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
          </>
        ) : (
          [26, 50, 74].map((x) => <Rect key={x} x={x - 7} y={43} width={14} height={14} rx={7} fill={theme.primary} />)
        )}
      </Svg>
    );
  const { on, off } = paths(muscle, v);
  const clip = `muscle-${muscle}`;
  return (
    <Svg width={size} height={size} viewBox={`${v.crop[0]} ${v.crop[1]} ${v.crop[2]} ${v.crop[2]}`}>
      <Path d={off} fill={theme.ghost} />
      {v.band ? (
        <>
          <Defs>
            <ClipPath id={clip}>
              {v.band === 'inner' ? (
                <Rect x={228} y={280} width={272} height={140} />
              ) : (
                <>
                  <Rect x={180} y={280} width={48} height={140} />
                  <Rect x={500} y={280} width={48} height={140} />
                </>
              )}
            </ClipPath>
          </Defs>
          <Path d={on} fill={theme.ghost} />
          <G clipPath={`url(#${clip})`}>
            <Path d={on} fill={theme.primary} />
          </G>
        </>
      ) : (
        <Path d={on} fill={theme.primary} />
      )}
    </Svg>
  );
}
