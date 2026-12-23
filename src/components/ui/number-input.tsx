import { useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { kgToTyped, typedToKg, type WeightUnit } from '@/lib/units';

type Props = Omit<TextInputProps, 'value' | 'onChange' | 'onChangeText' | 'keyboardType' | 'inputMode'> & {
  /** texte enregistré ; un poids y est toujours en kg */
  value: string | undefined;
  onChange: (value: string) => void;
  /** nombre entier : clavier sans virgule */
  whole?: boolean;
  /** champ de poids : unité montrée et tapée */
  unit?: WeightUnit;
};

/** Champ de nombre : garde ce qui est tapé tel quel (« 132, »), et enregistre un poids en kg même s'il est tapé en livres. */
export function NumberInput({ value = '', onChange, whole, unit = 'kg', ...props }: Props) {
  const lang = useTranslation().i18n.language;
  const [typed, setTyped] = useState<{ text: string; saved: string; unit: WeightUnit } | null>(null);
  // une valeur venue d'ailleurs (série précédente, dernière séance) a un point : on montre la virgule du français
  const shown = kgToTyped(value, unit);
  const text = typed && typed.saved === value && typed.unit === unit ? typed.text : lang.startsWith('fr') ? shown.replace('.', ',') : shown;
  return (
    <TextInput
      {...props}
      value={text}
      onChangeText={(v) => {
        const clean = v.replace(/[^0-9.,]/g, '').slice(0, 7);
        const saved = typedToKg(clean, unit).slice(0, 7);
        setTyped({ text: clean, saved, unit });
        onChange(saved);
      }}
      keyboardType={whole ? 'number-pad' : 'decimal-pad'}
      inputMode={whole ? 'numeric' : 'decimal'}
      maxLength={7}
    />
  );
}
