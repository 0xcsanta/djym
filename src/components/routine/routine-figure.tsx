import Svg, { Path } from 'react-native-svg';

import { BODY_BACK, BODY_FRONT } from '@/constants/body-map';
import { useTheme } from '@/hooks/use-theme';
import type { Zone } from '@/lib/zones';

/** Morceaux du dessin pour chaque zone, de face puis de dos. */
const PARTS: Record<Zone, [front: string[], back: string[]]> = {
  chest: [['chest'], []],
  back: [[], ['upper-back']],
  front_shoulder: [['deltoids'], []],
  side_shoulder: [['deltoids'], ['deltoids']],
  rear_shoulder: [[], ['deltoids']],
  biceps: [['biceps'], []],
  triceps: [[], ['triceps']],
  forearms: [['forearm'], ['forearm']],
  traps: [['trapezius'], ['trapezius']],
  abs: [['abs', 'obliques'], []],
  lower_back: [[], ['lower-back']],
  quadriceps: [['quadriceps'], []],
  hamstrings: [[], ['hamstring.1', 'hamstring.2', 'hamstring.3']],
  glutes: [[], ['gluteal.1']],
  calves: [['calves'], ['calves']],
  adductors: [['adductors'], ['adductors']],
  abductors: [[], ['gluteal.0', 'hamstring.0']],
};
const SIDES = [
  { map: BODY_FRONT, x: 54 },
  { map: BODY_BACK, x: 774 },
] as const;

/** Muscles allumés et reste du corps, réunis en deux tracés : la liste reste fluide avec vingt routines. */
const cache = new Map<string, { on: string; off: string }[]>();
function paths(zones: Zone[]) {
  const key = [...zones].sort().join();
  const known = cache.get(key);
  if (known) return known;
  const made = SIDES.map(({ map }, side) => {
    const lit = zones.flatMap((z) => PARTS[z][side]);
    let on = '';
    let off = '';
    for (const [name, d] of Object.entries(map)) {
      if (lit.some((p) => name === p || name.startsWith(`${p}.`))) on += d;
      else off += d;
    }
    return { on, off };
  });
  cache.set(key, made);
  return made;
}

/** Le corps de face et de dos, avec les muscles de la séance en couleur. Décoratif : le nom de la séance est à côté. */
export function RoutineFigure({ zones, height }: { zones: Zone[]; height: number }) {
  const theme = useTheme();
  return paths([...new Set(zones)]).map(({ on, off }, i) => (
    <Svg key={i} width={(height * 540) / 1400} height={height} viewBox={`${SIDES[i].x + 40} 100 540 1400`}>
      <Path d={off} fill={theme.ghost} />
      {on ? <Path d={on} fill={theme.primary} /> : null}
    </Svg>
  ));
}
