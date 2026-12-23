import { BodyMap2D } from '@/components/body3d/body-map-2d';
import type { BodyMode, BodyScene, Heat } from '@/lib/body-scene';
import type { Zone } from '@/lib/zones';

export type BodyModelProps = {
  heat: Heat;
  /** « charge » : muscles qui se rechargent, au lieu de muscles qui ont travaillé */
  mode?: BodyMode;
  /** corps de femme si c'est ce qui a été choisi dans le profil */
  female: boolean;
  selected: Zone | null;
  onSelect: (zone: Zone | null) => void;
  height: number;
  label: string;
  /** la scène 3D quand elle est prête, pour en faire une image (web) */
  onScene?: (scene: BodyScene | null) => void;
};

/** App native : version dessinée. Sur le web, voir body-model.web.tsx. */
export function BodyModel({ heat, mode, height, label }: BodyModelProps) {
  return <BodyMap2D heat={heat} mode={mode} height={height} label={label} />;
}
