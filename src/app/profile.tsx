import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GoalSheet } from '@/components/profile/goal-sheet';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { GOAL_ART, GymArt } from '@/components/ui/gym-art';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { PictureChoice, PictureChoices } from '@/components/ui/picture-choice';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { cycleStatus, useUserCycle } from '@/lib/cycle';
import { shareInvite } from '@/lib/invite';
import { clearLocalData } from '@/lib/local-data';
import { useUserMorphology } from '@/lib/morphology';
import { usePrefs } from '@/lib/prefs';
import { fetchProfileStats, pickAvatar, removeAvatar, useProfile, type ProfileStats } from '@/lib/profile';
import { TRAINING_GOALS } from '@/lib/progression';
import { disablePush } from '@/lib/push';
import { supabase } from '@/lib/supabase';
import { useUserWeakPoint, weakStatus } from '@/lib/weak-point';

/** Profil : qui je suis et comment je m'entraîne. Les réglages et les données ont leur propre page. */
export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const back = useBack('/');
  const user = useAuth().session?.user;
  const userId = user?.id;
  const displayName = useProfile((s) => (s.userId === userId ? s.displayName : ''));
  const avatarUrl = useProfile((s) => (s.userId === userId ? s.avatarUrl : null));
  const goal = usePrefs((s) => s.weeklyGoal);
  const trainingGoal = usePrefs((s) => s.trainingGoal);
  const morphoReady = Object.keys(useUserMorphology(userId).profile).length > 0;
  const cycle = cycleStatus(useUserCycle(userId));
  const weak = weakStatus(useUserWeakPoint(userId));
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [sheet, setSheet] = useState<'name' | 'photo' | 'goal' | 'training' | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [invite, setInvite] = useState<'copied' | 'error' | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      void useProfile.getState().load(userId);
      void fetchProfileStats().then((s) => s && setStats(s));
    }, [userId]),
  );

  const changePhoto = async (action: 'choose' | 'remove') => {
    setSheet(null);
    if (!userId) return;
    setPhotoBusy(true);
    setPhotoError(false);
    const result = action === 'choose' ? await pickAvatar(userId) : (await removeAvatar(userId)) ? 'ok' : 'error';
    setPhotoBusy(false);
    setPhotoError(result === 'error');
  };

  const sendInvite = async () => {
    const result = await shareInvite(i18n.language.startsWith('fr') ? 'fr' : 'en');
    setInvite(result === 'copied' || result === 'error' ? result : null);
  };

  const signOut = async () => {
    setLeaving(true);
    // téléphone partagé : plus de rappels pour ce compte sur cet appareil
    await disablePush().catch(() => undefined);
    await supabase.auth.signOut();
    clearLocalData();
  };

  const first = stats?.firstWorkout ? new Date(stats.firstWorkout) : null;
  const summary = stats?.workouts
    ? first
      ? t('profile.since', {
          count: stats.workouts,
          date: new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(first),
        })
      : t('progress.workouts', { count: stats.workouts })
    : (user?.email ?? '');
  const plan = [
    cycle && !cycle.done ? t('cycle.weekOf', { week: cycle.week, weeks: cycle.weeks }) : null,
    weak && !weak.done ? t(`coach.zones.${weak.zone}`) : null,
  ].filter(Boolean);

  return (
    <>
      <Page onBack={back}>
        <View style={styles.who}>
          <Pressable
            onPress={() => setSheet('photo')}
            disabled={photoBusy}
            accessibilityRole="button"
            accessibilityLabel={t('profile.photo.change')}>
            <Avatar url={avatarUrl} name={displayName || user?.email || ''} size={72} />
            {photoBusy ? (
              <View style={[styles.busy, { backgroundColor: theme.surface }]}>
                <ActivityIndicator color={theme.ink} />
              </View>
            ) : null}
          </Pressable>
          <Pressable onPress={() => setSheet('name')} accessibilityRole="button" accessibilityHint={t('profile.editName')} style={styles.flex}>
            <Text variant="display" tone={displayName ? 'ink' : 'accentText'} numberOfLines={2}>
              {displayName || t('profile.noName')}
            </Text>
            <Text variant="label" tone="ink2" numberOfLines={2}>
              {summary}
            </Text>
          </Pressable>
        </View>
        {photoError ? (
          <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
            {t('profile.photo.error')}
          </Text>
        ) : null}

        <Rows card>
          <Row icon="person-outline" label={t('profile.myProfile')} onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })} />
          <Row icon="trophy-outline" label={t('profile.trainingGoal')} value={t(`profile.trainingGoalShort.${trainingGoal}`)} onPress={() => setSheet('training')} />
          <Row icon="calendar-outline" label={t('home.goalSheet')} value={String(goal)} onPress={() => setSheet('goal')} />
          <Row icon="map-outline" label={t('plan.title')} value={plan.join(', ') || undefined} onPress={() => router.push('/plan')} />
          <Row icon="body-outline" label={t('morpho.entry')} value={morphoReady ? t('morpho.entryDone') : undefined} onPress={() => router.push('/morphology')} />
          <Row icon="flask-outline" label={t('supplements.title')} onPress={() => router.push('/supplements')} />
        </Rows>

        <Rows card>
          <Row
            icon="share-outline"
            label={t('profile.invite.send')}
            value={invite ? t(`profile.invite.${invite}`) : undefined}
            valueTone={invite === 'error' ? 'danger' : 'ink2'}
            trailing={null}
            onPress={sendInvite}
          />
          <Row icon="settings-outline" label={t('settings.title')} onPress={() => router.push('/settings')} />
          <Row icon="shield-checkmark-outline" label={t('account.title')} onPress={() => router.push('/account')} />
          <Row icon="information-circle-outline" label={t('about.title')} onPress={() => router.push('/about')} />
          <Row icon="log-out-outline" tone="danger" label={t('auth.signOut')} trailing={null} busy={leaving} onPress={signOut} />
        </Rows>
      </Page>

      <Sheet visible={sheet === 'photo'} onClose={() => setSheet(null)} title={t('profile.photo.title')}>
        <SheetAction label={t('profile.photo.choose')} icon="images-outline" onPress={() => changePhoto('choose')} />
        {avatarUrl ? <SheetAction label={t('profile.photo.remove')} icon="trash-outline" danger onPress={() => changePhoto('remove')} /> : null}
      </Sheet>

      {sheet === 'name' && userId ? <NameSheet userId={userId} initial={displayName} onClose={() => setSheet(null)} /> : null}

      <GoalSheet visible={sheet === 'goal'} onClose={() => setSheet(null)} />

      <Sheet visible={sheet === 'training'} onClose={() => setSheet(null)} title={t('profile.trainingGoal')}>
        <Text tone="ink2" style={styles.sheetHint}>
          {t('profile.trainingGoalHint')}
        </Text>
        <PictureChoices inset>
          {TRAINING_GOALS.map((g) => (
            <PictureChoice
              key={g}
              figure={<GymArt name={GOAL_ART[g]} size={70} />}
              label={t(`profile.trainingGoalShort.${g}`)}
              hint={t(`profile.trainingGoalReps.${g}`)}
              selected={trainingGoal === g}
              onPress={() => {
                usePrefs.getState().setTrainingGoal(g);
                setSheet(null);
              }}
            />
          ))}
        </PictureChoices>
      </Sheet>
    </>
  );
}

function NameSheet({ userId, initial, onClose }: { userId: string; initial: string; onClose: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setSaving(true);
    const ok = await useProfile.getState().setDisplayName(userId, name);
    setSaving(false);
    if (ok) onClose();
    else setError(t('profile.errorSave'));
  };
  return (
    <Sheet visible onClose={onClose} title={t('profile.editName')}>
      <View style={styles.form}>
        <TextField
          label={t('profile.nameLabel')}
          value={name}
          onChangeText={setName}
          placeholder={t('profile.namePlaceholder')}
          maxLength={50}
          autoFocus
          autoCapitalize="words"
          autoComplete="given-name"
          returnKeyType="done"
          onSubmitEditing={save}
          hint={t('profile.nameHint')}
          error={error}
        />
        <Button label={t('profile.save')} onPress={save} loading={saving} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  who: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  busy: { ...StyleSheet.absoluteFill, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  sheetHint: { paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  form: { paddingHorizontal: PagePadding, gap: Spacing.three, paddingBottom: Spacing.two },
});
