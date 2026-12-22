import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AuthScreen, FormError } from '@/components/auth/auth-screen';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { authErrorKey, PASSWORD_MIN_LENGTH } from '@/lib/auth-errors';
import { isLeakedPassword } from '@/lib/leaked-password';
import { supabase } from '@/lib/supabase';

export default function NewPasswordScreen() {
  const { t } = useTranslation();
  const { setRecovering } = useAuth();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    if (password.length < PASSWORD_MIN_LENGTH) return setError(t('auth.errors.passwordTooShort'));
    setLoading(true);
    if (await isLeakedPassword(password)) {
      setLoading(false);
      return setError(t('auth.errors.passwordLeaked'));
    }
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (err) return setError(t(authErrorKey(err)));
    setRecovering(false); // le routeur affiche l'app
  };

  return (
    <AuthScreen title={t('auth.newPasswordTitle')} subtitle={t('auth.newPasswordSubtitle')}>
      <View style={styles.group}>
        <TextField
          label={t('auth.newPassword')}
          hint={t('auth.passwordHint')}
          value={password}
          onChangeText={setPassword}
          password
          autoComplete="new-password"
          textContentType="newPassword"
          autoFocus
          onSubmitEditing={save}
        />
        <FormError message={error} />
        <Button label={t('auth.savePassword')} onPress={save} loading={loading} />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({ group: { gap: Spacing.three } });
