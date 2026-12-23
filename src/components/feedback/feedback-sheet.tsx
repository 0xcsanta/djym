import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { PressScale } from '@/components/ui/motion';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { FEEDBACK_LENGTH, FEEDBACK_STEPS, RATINGS, sendFeedback, type FeedbackDue } from '@/lib/feedback';

type Props = { userId: string; due: FeedbackDue; visible: boolean; onClose: () => void };

/** Une note et un mot libre : ce qu'il faudrait améliorer ou ajouter. */
export function FeedbackSheet({ userId, due, visible, onClose }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | 'sent'>('idle');
  const last = due.step === FEEDBACK_STEPS[FEEDBACK_STEPS.length - 1];

  const send = async () => {
    setState('busy');
    setState((await sendFeedback(userId, { rating, message, workouts: due.workouts })) ? 'sent' : 'failed');
  };

  if (state === 'sent')
    return (
      <Sheet visible={visible} onClose={onClose} title={t('feedback.thanks')}>
        <View style={styles.body}>
          <Text tone="ink2">{t('feedback.thanksBody')}</Text>
          <Button label={t('common.close')} onPress={onClose} />
        </View>
      </Sheet>
    );

  return (
    <Sheet visible={visible} onClose={onClose} title={t('feedback.title')}>
      <View style={styles.body}>
        <Text tone="ink2">{t('feedback.intro', { count: due.workouts })}</Text>
        <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel={t('feedback.rating')}>
          {RATINGS.map((n) => {
            const on = rating !== null && n <= rating;
            return (
              <PressScale
                key={n}
                to={0.85}
                onPress={() => setRating(n)}
                accessibilityRole="radio"
                aria-checked={rating === n}
                accessibilityLabel={t('feedback.stars', { count: n })}
                style={styles.star}>
                <Ionicons name={on ? 'star' : 'star-outline'} size={36} color={on ? theme.primary : theme.ink2} />
              </PressScale>
            );
          })}
        </View>
        <TextField
          label={t('feedback.message')}
          placeholder={t('feedback.placeholder')}
          value={message}
          onChangeText={setMessage}
          maxLength={FEEDBACK_LENGTH}
          multiline
          style={styles.input}
          hint={t('feedback.note')}
          error={state === 'failed' ? t('feedback.failed') : null}
        />
        <View>
          <Button label={t('feedback.send')} disabled={rating === null && !message.trim()} loading={state === 'busy'} onPress={send} />
          <Button variant="ghost" label={t(last ? 'feedback.no' : 'feedback.later')} onPress={onClose} />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.one },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  star: { width: 52, minHeight: TouchTarget + 4, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 104, textAlignVertical: 'top' },
});
