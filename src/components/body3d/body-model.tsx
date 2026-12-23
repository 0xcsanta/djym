import { BodyMap2D } from '@/components/body3d/body-map-2d';
import type { Heat } from '@/lib/body-scene';
import type { Zone } from '@/lib/zones';

export type BodyModelProps = {
  heat: Heat;
  /** corps de femme si c'est ce qui a été choisi dans le profil */
  female: boolean;
  selected: Zone | null;
  onSelect: (zone: Zone | null) => void;
  height: number;
  label: string;
};

/** App native : version dessinée. Sur le web, voir body-model.web.tsx. */
export function BodyModel({ heat, height, label }: BodyModelProps) {
  return <BodyMap2D heat={heat} height={height} label={label} />;
}
