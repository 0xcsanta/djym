import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { HealthConsentCard } from '@/components/health/health-consent-card';
import { Button } from '@/components/ui/button';
import { GlassCard, ScreenGlow } from '@/components/ui/glass';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ageFrom, useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { currentSubscription, disablePush, enablePush, pushSupport, testPush } from '@/lib/push';
import {
  CATALOG,
  catalogItem,
  MAX_SUPPLEMENTS,
  TIMES_OF_DAY,
  useSupplements,
  useUserSupplements,
  type DoseContext,
  type Supplement,
  type SupplementKind,
  type TimeOfDay,
} from '@/lib/supplements';

/** Heures proposées pour le rappel : de 6 h à 22 h, toutes les 30 min. */
const REMINDER_TIMES = Array.from({ length: 33 }, (_, i) => {
  const m = 360 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}`;
});

/** Dose courte enregistrée par défaut quand on ajoute un complément du catalogue. */
function defaultDose(kind: SupplementKind, c: DoseContext): string | null {
  const hint = catalogItem(kind)?.dose(c);
  const p = hint?.params ?? {};
  switch (kind) {
    case 'creatine':
      return `${p.g} g`;
    case 'whey':
      return `${p.g} g`;
    case 'vitamin_d':
      return `${p.ug} µg`;
    case 'omega_3':
      return `${p.mg} mg`;
    case 'magnesium':
      return `${p.max} mg`;
    case 'caffeine':
      return p.mg ? `${p.mg} mg` : null;
    default:
      return null;
  }
}

/** Compléments du jour, catalogue avec repères de dose, rappel par notification. */
export default function SupplementsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  const { list, today } = useUserSupplements(userId);
  const [weight, setWeight] = useState<number | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [editing, setEditing] = useState<Supplement | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const [pushOn, setPushOn] = useState<boolean | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const consented = !!account?.healthConsentAt;
  const ctx: DoseContext = { weightKg: weight, sex: account?.sex ?? null, age: ageFrom(account?.birthYear ?? null) };
  const support = pushSupport();

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      void useAccount.getState().load(userId);
      void useSupplements.getState().load(userId);
    }, [userId]),
  );

  useEffect(() => {
    if (consented) void fetchLatestWeight().then(setWeight);
  }, [consented]);

  useEffect(() => {
    void currentSubscription().then((s) => setPushOn(!!s));
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(id);
  }, [notice]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const add = async (kind: SupplementKind, name: string | null) => {
    if (!userId) return;
    const item = catalogItem(kind);
    const res = await useSupplements
      .getState()
      .add(userId, { kind, name, dose: defaultDose(kind, ctx), timeOfDay: item?.time ?? 'morning' });
    if (!res.ok)
      setNotice({
        text: t(res.error === 'limit' ? 'supplements.limit' : res.error === 'consent' ? 'consent.required' : 'supplements.offline', {
          count: MAX_SUPPLEMENTS,
        }),
        error: true,
      });
  };

  const toggle = async (id: string) => {
    if (!userId) return;
    const ok = await useSupplements.getState().toggle(userId, id);
    if (!ok) setNotice({ text: t('supplements.offline'), error: true });
  };

  const setReminders = async (on: boolean) => {
    if (!userId) return;
    setPushBusy(true);
    if (on) {
      const res = await enablePush();
      if (res !== 'ok') {
        setPushBusy(false);
        setNotice({ text: t(res === 'denied' ? 'reminders.denied' : 'reminders.error'), error: true });
        return;
      }
      setPushOn(true);
      const ok = await useAccount
        .getState()
        .update(userId, { remindersEnabled: true, reminderTime: account?.reminderTime ?? '09:00' });
      if (!ok) setNotice({ text: t('reminders.error'), error: true });
    } else {
      await disablePush();
      setPushOn(false);
      await useAccount.getState().update(userId, { remindersEnabled: false });
    }
    setPushBusy(false);
  };

  const sendTest = async () => {
    setPushBusy(true);
    const sent = await testPush();
    setPushBusy(false);
    setNotice(sent ? { text: t('reminders.testSent'), error: false } : { text: t('reminders.testFailed'), error: true });
  };

  const label = (s: Supplement) => (s.kind === 'custom' ? (s.name ?? t('supplements.custom')) : t(`supplements.kinds.${s.kind}`));
  const doneCount = list.filter((s) => today.includes(s.id)).length;
  const remindersActive = !!account?.remindersEnabled && !!pushOn;

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <View style={styles.headerInner}>
          <Pressable onPress={leave} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('body.back')} style={styles.headerBtn}>
            <Ionicons name="chevron-back" size={26} color={theme.accentText} />
          </Pressable>
          <Text variant="bodyStrong" style={styles.headerTitle} accessibilityRole="header">
            {t('supplements.title')}
          </Text>
          <View style={styles.headerBtn} />
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        {!account ? (
          <ActivityIndicator color={theme.ink2} />
        ) : !consented ? (
          <HealthConsentCard userId={userId} />
        ) : (
          <>
            <View style={styles.titleRow}>
              <Text variant="title" style={styles.flex}>
                {t('supplements.today')}
              </Text>
              {list.length ? (
                <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.bold }}>
                  {t('supplements.progress', { done: doneCount, total: list.length })}
                </Text>
              ) : null}
            </View>

            {list.length === 0 ? (
              <Text tone="ink2">{t('supplements.empty')}</Text>
            ) : (
              <GlassCard style={styles.listCard}>
                {list.map((s, i) => {
                  const taken = today.includes(s.id);
                  const hint = catalogItem(s.kind)?.dose(ctx);
                  return (
                    <View key={s.id} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.line }]}>
                      <Pressable
                        onPress={() => toggle(s.id)}
                        hitSlop={6}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: taken }}
                        accessibilityLabel={label(s)}
                        style={[
                          styles.check,
                          { borderColor: taken ? theme.ok : theme.ink2, backgroundColor: taken ? theme.ok : 'transparent' },
                        ]}>
                        {taken ? <Ionicons name="checkmark" size={20} color={theme.bg} /> : null}
                      </Pressable>
                      <Pressable onPress={() => setEditing(s)} accessibilityRole="button" style={styles.rowText}>
                        <Text variant="bodyStrong" style={taken ? { color: theme.ink2 } : null}>
                          {label(s)}
                        </Text>
                        <Text variant="caption" tone="ink2">
                          {[s.dose, t(`supplements.times.${s.timeOfDay}`)].filter(Boolean).join(' · ')}
                        </Text>
                        {hint ? (
                          <Text variant="caption" tone="ink2" style={styles.hint}>
                            {t(`supplements.doses.${hint.key}`, hint.params ?? {})} ({hint.source})
                          </Text>
                        ) : null}
                      </Pressable>
                      <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
                    </View>
                  );
                })}
              </GlassCard>
            )}

            <Button
              variant={list.length ? 'secondary' : 'primary'}
              label={t('supplements.add')}
              icon={<Ionicons name="add" size={22} color={list.length ? theme.ink : theme.onPrimary} />}
              disabled={list.length >= MAX_SUPPLEMENTS}
              onPress={() => setCatalogOpen(true)}
            />

            {/* Rappels */}
            <View style={styles.section}>
              <Text variant="heading" accessibilityRole="header">
                {t('reminders.title')}
              </Text>
              <GlassCard style={styles.reminderCard}>
                {support === 'ok' ? (
                  <>
                    <View style={styles.reminderRow}>
                      <Ionicons name="notifications-outline" size={22} color={theme.accentText} />
                      <View style={styles.flex}>
                        <Text variant="bodyStrong">{t('reminders.daily')}</Text>
                        <Text variant="caption" tone="ink2">
                          {t('reminders.dailyHint')}
                        </Text>
                      </View>
                      {pushBusy ? (
                        <ActivityIndicator color={theme.ink2} />
                      ) : (
                        <Switch
                          value={remindersActive}
                          onValueChange={setReminders}
                          trackColor={{ true: theme.primary, false: theme.surface2 }}
                          accessibilityLabel={t('reminders.daily')}
                        />
                      )}
                    </View>
                    {remindersActive ? (
                      <>
                        <Pressable
                          onPress={() => setTimeOpen(true)}
                          accessibilityRole="button"
                          style={[styles.timeRow, { borderTopColor: theme.line }]}>
                          <Text style={styles.flex}>{t('reminders.time')}</Text>
                          <Text variant="bodyStrong" tone="accentText">
                            {account.reminderTime ?? '09:00'}
                          </Text>
                          <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
                        </Pressable>
                        <Button variant="ghost" label={t('reminders.test')} onPress={sendTest} />
                      </>
                    ) : null}
                  </>
                ) : (
                  <View style={styles.reminderRow}>
                    <Ionicons name="information-circle-outline" size={22} color={theme.ink2} />
                    <Text tone="ink2" style={styles.flex}>
                      {t(`reminders.support.${support}`)}
                    </Text>
                  </View>
                )}
              </GlassCard>
            </View>

            <Text variant="caption" tone="ink2">
              {t('supplements.disclaimer')}
            </Text>
          </>
        )}

        {notice ? (
          <Text variant="label" tone={notice.error ? 'danger' : 'okText'} accessibilityLiveRegion="polite">
            {notice.text}
          </Text>
        ) : null}
      </ScrollView>

      <Sheet visible={catalogOpen} onClose={() => setCatalogOpen(false)} title={t('supplements.add')}>
        <ScrollView style={styles.sheetScroll}>
          {CATALOG.map((c) => {
            const hint = c.dose(ctx);
            const already = list.some((s) => s.kind === c.kind);
            return (
              <Pressable
                key={c.kind}
                disabled={already}
                onPress={() => {
                  setCatalogOpen(false);
                  void add(c.kind, null);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.catalogRow, { opacity: already ? 0.45 : 1 }, pressed && { backgroundColor: theme.surface2 }]}>
                <View style={[styles.catalogIcon, { backgroundColor: theme.surface2 }]}>
                  <Ionicons name={c.icon} size={20} color={theme.accentText} />
                </View>
                <View style={styles.flex}>
                  <Text variant="bodyStrong">
                    {t(`supplements.kinds.${c.kind}`)}
                    {already ? ` · ${t('supplements.already')}` : ''}
                  </Text>
                  <Text variant="caption" tone="ink2">
                    {t(`supplements.doses.${hint.key}`, hint.params ?? {})} ({hint.source})
                  </Text>
                </View>
              </Pressable>
            );
          })}
          <SheetAction
            label={t('supplements.customAdd')}
            icon="create-outline"
            onPress={() => {
              setCatalogOpen(false);
              setCustomOpen(true);
            }}
          />
        </ScrollView>
      </Sheet>

      {customOpen ? (
        <CustomSheet
          onClose={() => setCustomOpen(false)}
          onSave={async (name) => {
            setCustomOpen(false);
            await add('custom', name);
          }}
        />
      ) : null}

      {editing ? (
        <EditSheet
          supplement={editing}
          title={label(editing)}
          onClose={() => setEditing(null)}
          onError={() => setNotice({ text: t('supplements.offline'), error: true })}
        />
      ) : null}

      <Sheet visible={timeOpen} onClose={() => setTimeOpen(false)} title={t('reminders.time')}>
        <ScrollView style={styles.sheetScroll}>
          {REMINDER_TIMES.map((time) => (
            <SheetAction
              key={time}
              label={time}
              selected={(account?.reminderTime ?? '09:00') === time}
              onPress={async () => {
                setTimeOpen(false);
                if (userId) {
                  const ok = await useAccount.getState().update(userId, { reminderTime: time, remindersEnabled: true });
                  if (!ok) setNotice({ text: t('reminders.error'), error: true });
                }
              }}
            />
          ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}

function CustomSheet({ onClose, onSave }: { onClose: () => void; onSave: (name: string) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  return (
    <Sheet visible onClose={onClose} title={t('supplements.customAdd')}>
      <View style={styles.sheetBody}>
        <TextField
          label={t('supplements.name')}
          placeholder={t('supplements.namePlaceholder')}
          value={name}
          onChangeText={(v) => setName(v.slice(0, 60))}
          maxLength={60}
          autoFocus
        />
        <Button label={t('supplements.save')} disabled={!name.trim()} onPress={() => onSave(name.trim())} />
      </View>
    </Sheet>
  );
}

function EditSheet({
  supplement,
  title,
  onClose,
  onError,
}: {
  supplement: Supplement;
  title: string;
  onClose: () => void;
  onError: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [dose, setDose] = useState(supplement.dose ?? '');
  const [time, setTime] = useState<TimeOfDay>(supplement.timeOfDay);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const save = async () => {
    setBusy(true);
    const ok = await useSupplements.getState().edit(supplement.id, { dose: dose.trim() || null, timeOfDay: time });
    setBusy(false);
    if (!ok) onError();
    onClose();
  };

  const remove = async () => {
    setBusy(true);
    const ok = await useSupplements.getState().remove(supplement.id);
    setBusy(false);
    if (!ok) onError();
    onClose();
  };

  return (
    <Sheet visible onClose={onClose} title={title}>
      <View style={styles.sheetBody}>
        <TextField
          label={t('supplements.dose')}
          placeholder={t('supplements.dosePlaceholder')}
          value={dose}
          onChangeText={(v) => setDose(v.slice(0, 40))}
          maxLength={40}
        />
        <Text variant="label" tone="ink2">
          {t('supplements.when')}
        </Text>
        <View style={styles.timeChips}>
          {TIMES_OF_DAY.map((x) => {
            const on = x === time;
            return (
              <Pressable
                key={x}
                onPress={() => setTime(x)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[styles.timeChip, { backgroundColor: on ? theme.primary : theme.surface2 }]}>
                <Text variant="label" style={{ color: on ? theme.onPrimary : theme.ink }}>
                  {t(`supplements.times.${x}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Button label={t('supplements.save')} onPress={save} loading={busy} />
        {confirm ? (
          <Button variant="danger" label={t('supplements.removeConfirm')} onPress={remove} />
        ) : (
          <Button variant="ghost" label={t('supplements.remove')} onPress={() => setConfirm(true)} />
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {},
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget + 8,
    paddingHorizontal: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  headerBtn: { width: 56, minHeight: TouchTarget, justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three, gap: Spacing.three },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  listCard: { padding: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  check: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  hint: { marginTop: 2 },
  section: { gap: Spacing.two, marginTop: Spacing.two },
  reminderCard: { gap: Spacing.two, padding: 14 },
  reminderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, paddingTop: 12, minHeight: TouchTarget },
  sheetScroll: { maxHeight: 460 },
  sheetBody: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  catalogRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: Spacing.three },
  catalogIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  timeChips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  timeChip: { minHeight: 38, paddingHorizontal: 12, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
});
