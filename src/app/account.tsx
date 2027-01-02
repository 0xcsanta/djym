import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { HealthConsentCard } from '@/components/health/health-consent-card';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useAccount, useUserAccount } from '@/lib/account';
import { useBodyCache } from '@/lib/body-cache';
import { useAuth } from '@/lib/auth-context';
import { useFasting } from '@/lib/fasting';
import { clearLocalData } from '@/lib/local-data';
import { useMealPlan } from '@/lib/meal-plan';
import { useMorphology } from '@/lib/morphology';
import { useNutrition } from '@/lib/nutrition';
import { deleteAccount, exportData } from '@/lib/profile';
import { disablePush } from '@/lib/push';
import { useRecipes } from '@/lib/recipes';
import { useSupplements } from '@/lib/supplements';

/** Données et confidentialité : importer, exporter, accord santé, suppression du compte. */
export default function AccountScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const back = useBack('/profile');
  const user = useAuth().session?.user;
  const userId = user?.id;
  const account = useUserAccount(userId);
  const consentAt = account?.healthConsentAt;
  const [sheet, setSheet] = useState<'health' | 'delete' | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  const runExport = async () => {
    setExporting(true);
    setNotice(null);
    const ok = await exportData();
    setExporting(false);
    setNotice({ text: t(ok ? 'profile.exportDone' : 'profile.exportError'), error: !ok });
  };

  const withdraw = async () => {
    if (!userId) return;
    setWithdrawing(true);
    const ok = await useAccount.getState().withdrawConsent(userId);
    if (ok) {
      await disablePush().catch(() => undefined);
      useSupplements.getState().clear();
      useBodyCache.getState().clear();
      useNutrition.getState().clear();
      useRecipes.getState().clear();
      useFasting.setState({ fast: null, eatUntil: null });
      useMealPlan.setState({ items: [], weeks: {}, extras: [], favorites: [] });
      useMorphology.getState().clear();
    }
    setWithdrawing(false);
    setSheet(null);
    setNotice({ text: t(ok ? 'consent.withdrawn' : 'consent.error'), error: !ok });
  };

  return (
    <>
      <Page title={t('account.title')} onBack={back}>
        <Text tone="ink2">{t('account.signedInAs', { email: user?.email ?? '' })}</Text>
        {notice ? (
          <Text variant="label" tone={notice.error ? 'danger' : 'okText'} accessibilityLiveRegion="polite">
            {notice.text}
          </Text>
        ) : null}
        <Rows card>
          {/* lecture de fichier : web seulement pour l'instant (l'app mobile demandera expo-document-picker) */}
          {Platform.OS === 'web' ? <Row icon="download-outline" label={t('imports.entry')} onPress={() => router.push('/import-history')} /> : null}
          <Row icon="document-text-outline" label={t('profile.export')} hint={t('profile.exportHint')} trailing={null} busy={exporting} onPress={runExport} />
        </Rows>
        <Rows card>
          <Row
            icon="heart-outline"
            label={t('consent.title')}
            value={t(consentAt ? 'consent.given' : 'consent.notGiven')}
            onPress={() => {
              setConfirmWithdraw(false);
              setSheet('health');
            }}
          />
          <Row icon="lock-closed-outline" label={t('profile.privacy')} onPress={() => router.push('/privacy')} />
          <Row icon="trash-outline" label={t('profile.deleteAccount')} tone="danger" trailing={null} onPress={() => setSheet('delete')} />
        </Rows>
      </Page>

      <Sheet visible={sheet === 'health'} onClose={() => setSheet(null)} title={consentAt ? t('consent.title') : undefined}>
        <View style={styles.form}>
          {consentAt ? (
            <>
              <Text tone="ink2">
                {t('consent.givenOn', { date: new Date(consentAt).toLocaleDateString(i18n.language) })} {t('consent.withdrawHint')}
              </Text>
              {confirmWithdraw ? (
                <Button variant="danger" label={t('consent.withdrawConfirm')} loading={withdrawing} onPress={withdraw} />
              ) : (
                <Button variant="secondary" label={t('consent.withdraw')} onPress={() => setConfirmWithdraw(true)} />
              )}
            </>
          ) : (
            <HealthConsentCard userId={userId} onAccepted={() => setSheet(null)} />
          )}
        </View>
      </Sheet>

      {sheet === 'delete' ? <DeleteSheet onClose={() => setSheet(null)} /> : null}
    </>
  );
}

function DeleteSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const word = t('profile.deleteWord');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = typed.trim().toUpperCase() === word;
  const confirm = async () => {
    if (!ok) return;
    setBusy(true);
    setError(null);
    // en cas de succès, la déconnexion renvoie vers l'écran de connexion
    const done = await deleteAccount();
    if (done) clearLocalData({ everything: true });
    else {
      setBusy(false);
      setError(t('profile.deleteError'));
    }
  };
  return (
    <Sheet visible onClose={busy ? () => {} : onClose} title={t('profile.deleteTitle')}>
      <View style={styles.form}>
        <Text tone="ink2">{t('profile.deleteBody')}</Text>
        <TextField
          label={t('profile.deleteConfirmLabel', { word })}
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder={word}
          error={error}
        />
        <Button variant="danger" label={t('profile.deleteConfirm')} onPress={confirm} loading={busy} disabled={!ok} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  form: { paddingHorizontal: PagePadding, gap: Spacing.three, paddingBottom: Spacing.two },
});
