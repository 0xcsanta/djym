import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { FoodArt } from '@/components/nutrition/food-art';
import { Tile } from '@/components/ui/tiles';
import { useNow } from '@/hooks/use-now';
import { isSurelyAdult } from '@/lib/account';
import { fastStatus, isUnderweight, useFasting } from '@/lib/fasting';

/** Jeûne du compte connecté, et s'il peut en commencer un : jamais pour un mineur ou une personne trop maigre. */
export function useFastingAllowed(userId: string | undefined, birthYear: number | null, heightCm: number | null, weightKg: number | null, now: number) {
  const mine = useFasting((s) => !!userId && s.userId === userId);
  const fast = useFasting((s) => s.fast);
  const eatUntil = useFasting((s) => s.eatUntil);
  return {
    running: mine ? fast : null,
    eating: mine && eatUntil && eatUntil > now ? eatUntil : null,
    allowed: isSurelyAdult(birthYear) && !isUnderweight(weightKg, heightCm),
  };
}

type Props = { userId: string; birthYear: number | null; heightCm: number | null; weightKg: number | null };

/** Tuile de l'onglet Nutrition vers le jeûne : invisible si la personne ne peut pas s'en servir. */
export function FastingTile({ userId, birthYear, heightCm, weightKg }: Props) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const now = useNow(30000);
  const { running, eating, allowed } = useFastingAllowed(userId, birthYear, heightCm, weightKg, now);
  if (!running && !allowed) return null;

  const clock = (ms: number) => new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
  const st = running ? fastStatus(running, now) : null;
  const value = st
    ? st.done
      ? t('nutrition.fasting.done')
      : t('nutrition.fasting.until', { time: clock(st.endsAt) })
    : eating
      ? t('nutrition.fasting.eating', { time: clock(eating) })
      : undefined;
  return (
    <Tile
      label={t('nutrition.fasting.title')}
      hint={value}
      hintTone={st?.done ? 'okText' : 'ink2'}
      figure={<FoodArt name="fasting" size={48} />}
      onPress={() => router.push('/fasting')}
    />
  );
}
