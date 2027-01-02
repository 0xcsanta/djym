import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { HealthConsentCard } from '@/components/health/health-consent-card';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Row, Rows, Switch } from '@/components/ui/list';
import { IconButton, Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { ageFrom, useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { parseNum } from '@/lib/parse-num';
import { currentSubscription, disablePush, enablePush, pushSupport, testPush } from '@/lib/push';
import {
  canFeed,
  CATALOG,
  catalogItem,
  MAX_SUPPLEMENTS,
  TIMES_OF_DAY,
  useSupplements,
  useUserSupplements,
  wheyValues,
  type DoseContext,
  type Supplement,
  type SupplementKind,
  type TimeOfDay,
} from '@/lib/supplements';
import { fetchWeeklyPush } from '@/lib/weekly-push';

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
    if (consented) void fetchLatestWeight(userId).then(setWeight);
  }, [consented, userId]);

  useEffect(() => {
    void currentSubscription().then((s) => setPushOn(!!s));
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(id);
  }, [notice]);

  const leave = useBack('/');

  const add = async (kind: SupplementKind, name: string | null, values: Values = NO_VALUES) => {
    if (!userId) return;
    const item = catalogItem(kind);
    const dose = defaultDose(kind, ctx);
    const fed = kind === 'whey' ? (wheyValues(dose) ?? values) : values;
    const res = await useSupplements.getState().add(userId, { kind, name, dose, timeOfDay: item?.time ?? 'morning', ...fed });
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
      const ok = await useAccount.getState().update(userId, { remindersEnabled: true, reminderTime: account?.reminderTime ?? '09:00' });
      if (!ok) setNotice({ text: t('reminders.error'), error: true });
    } else {
      // l'abonnement sert aussi à la notification du lundi
      if (!(await fetchWeeklyPush(userId))) {
        await disablePush();
        setPushOn(false);
      }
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
  const doseText = (kind: Supplement['kind']) => {
    const hint = catalogItem(kind)?.dose(ctx);
    return hint ? `${t(`supplements.doses.${hint.key}`, hint.params ?? {})} (${hint.source})` : undefined;
  };
  const remindersActive = !!account?.remindersEnabled && !!pushOn;

  return (
    <>
      <Page
        title={t('supplements.title')}
        onBack={leave}
        footer={
          notice ? (
            <Text variant="label" tone={notice.error ? 'danger' : 'okText'} accessibilityLiveRegion="polite">
              {notice.text}
            </Text>
          ) : undefined
        }>
        {!account ? (
          <ActivityIndicator color={theme.ink2} />
        ) : !consented ? (
          <HealthConsentCard userId={userId} />
        ) : (
          <>
            {list.length === 0 ? (
              <Text tone="ink2">{t('supplements.empty')}</Text>
            ) : (
              <View style={[styles.list, { borderBottomColor: theme.line }]}>
                {list.map((s) => {
                  const taken = today.includes(s.id);
                  return (
                    <SwipeToDelete key={s.id} kind="supplement" name={label(s)} onDelete={() => useSupplements.getState().remove(s.id)}>
                      <View style={[styles.row, { borderTopColor: theme.line }]}>
                        <Pressable
                          onPress={() => toggle(s.id)}
                          accessibilityRole="checkbox"
                          aria-checked={taken}
                          accessibilityLabel={label(s)}
                          style={({ pressed }) => [styles.main, pressed && { opacity: 0.6 }]}>
                          <Ionicons
                            name={taken ? 'checkmark-circle' : 'ellipse-outline'}
                            size={28}
                            color={taken ? theme.okText : theme.ink2}
                          />
                          <View style={styles.flex}>
                            <Text variant="bodyStrong" tone={taken ? 'ink2' : 'ink'}>
                              {label(s)}
                            </Text>
                            <Text variant="caption" tone="ink2">
                              {[s.dose, t(`supplements.times.${s.timeOfDay}`).toLowerCase()].filter(Boolean).join(', ')}
                            </Text>
                          </View>
                        </Pressable>
                        <IconButton
                          icon="ellipsis-horizontal"
                          size={20}
                          tone="ink2"
                          label={t('supplements.edit', { name: label(s) })}
                          onPress={() => setEditing(s)}
                        />
                      </View>
                    </SwipeToDelete>
                  );
                })}
              </View>
            )}

            <Button
              variant={list.length ? 'ghost' : 'primary'}
              label={t('supplements.add')}
              disabled={list.length >= MAX_SUPPLEMENTS}
              onPress={() => setCatalogOpen(true)}
            />

            {support === 'ok' && list.length ? (
              <Rows card>
                <Row
                  icon="notifications-outline"
                  label={t('reminders.daily')}
                  hint={t('reminders.dailyHint')}
                  role="switch"
                  checked={remindersActive}
                  busy={pushBusy}
                  trailing={<Switch on={remindersActive} />}
                  onPress={() => setReminders(!remindersActive)}
                />
                {remindersActive ? (
                  <>
                    <Row icon="time-outline" label={t('reminders.time')} value={account.reminderTime ?? '09:00'} onPress={() => setTimeOpen(true)} />
                    <Row icon="paper-plane-outline" label={t('reminders.test')} onPress={sendTest} trailing={null} />
                  </>
                ) : null}
              </Rows>
            ) : list.length ? (
              <Text variant="label" tone="ink2">
                {t(`reminders.support.${support}`)}
              </Text>
            ) : null}

            <Text variant="caption" tone="ink2">
              {t('supplements.disclaimer')}
            </Text>
          </>
        )}
      </Page>

      <Sheet visible={catalogOpen} onClose={() => setCatalogOpen(false)} title={t('supplements.add')}>
        {CATALOG.map((c) => {
          const already = list.some((s) => s.kind === c.kind);
          return (
            <SheetAction
              key={c.kind}
              label={t(`supplements.kinds.${c.kind}`)}
              hint={already ? t('supplements.already') : doseText(c.kind)}
              disabled={already}
              onPress={() => {
                setCatalogOpen(false);
                void add(c.kind, null);
              }}
            />
          );
        })}
        <SheetAction
          label={t('supplements.customAdd')}
          onPress={() => {
            setCatalogOpen(false);
            setCustomOpen(true);
          }}
        />
      </Sheet>

      {customOpen ? (
        <CustomSheet
          onClose={() => setCustomOpen(false)}
          onSave={async (name, values) => {
            setCustomOpen(false);
            await add('custom', name, values);
          }}
        />
      ) : null}

      {editing ? (
        <EditSheet
          supplement={editing}
          title={label(editing)}
          reference={doseText(editing.kind)}
          onClose={() => setEditing(null)}
          onError={() => setNotice({ text: t('supplements.offline'), error: true })}
        />
      ) : null}

      <Sheet visible={timeOpen} onClose={() => setTimeOpen(false)} title={t('reminders.time')}>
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
      </Sheet>
    </>
  );
}

/** Ce qu'une prise ajoute au journal du jour. */
type Values = { protein: number | null; kcal: number | null };
const NO_VALUES: Values = { protein: null, kcal: null };

/** Champs tapés -> valeurs. Vide ou zéro : rien n'est compté. */
function readValues(protein: string, kcal: string): Values {
  const read = (s: string, max: number) => {
    const v = parseNum(s);
    return v > 0 ? Math.min(max, v) : null;
  };
  return { protein: read(protein, 200), kcal: read(kcal, 2000) };
}

/** Protéines et calories d'une prise, comptées dans la nutrition quand on coche. */
function ValueFields({ protein, kcal, onChange }: { protein: string; kcal: string; onChange: (protein: string, kcal: string) => void }) {
  const { t } = useTranslation();
  const clean = (s: string) => s.replace(/[^0-9.,]/g, '').slice(0, 6);
  return (
    <View style={styles.values}>
      <View style={styles.pair}>
        <View style={styles.flex}>
          <TextField label={t('supplements.protein')} value={protein} onChangeText={(s) => onChange(clean(s), kcal)} keyboardType="decimal-pad" inputMode="decimal" />
        </View>
        <View style={styles.flex}>
          <TextField label={t('supplements.kcal')} value={kcal} onChangeText={(s) => onChange(protein, clean(s))} keyboardType="decimal-pad" inputMode="decimal" />
        </View>
      </View>
      <Text variant="caption" tone="ink2">
        {t('supplements.valuesHint')}
      </Text>
    </View>
  );
}

function CustomSheet({ onClose, onSave }: { onClose: () => void; onSave: (name: string, values: Values) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [protein, setProtein] = useState('');
  const [kcal, setKcal] = useState('');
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
        <ValueFields
          protein={protein}
          kcal={kcal}
          onChange={(p, k) => {
            setProtein(p);
            setKcal(k);
          }}
        />
        <Button label={t('supplements.save')} disabled={!name.trim()} onPress={() => onSave(name.trim(), readValues(protein, kcal))} />
      </View>
    </Sheet>
  );
}

function EditSheet({
  supplement,
  title,
  reference,
  onClose,
  onError,
}: {
  supplement: Supplement;
  title: string;
  /** repère de dose et sa source */
  reference?: string;
  onClose: () => void;
  onError: () => void;
}) {
  const { t } = useTranslation();
  const [dose, setDose] = useState(supplement.dose ?? '');
  const [time, setTime] = useState<TimeOfDay>(supplement.timeOfDay);
  const whey = supplement.kind === 'whey';
  const known = supplement.protein !== null || supplement.kcal !== null;
  const show = (v: number | null | undefined) => (v ? String(v) : '');
  const [values, setValues] = useState(() => {
    const v = known || !whey ? supplement : wheyValues(supplement.dose);
    return { protein: show(v?.protein), kcal: show(v?.kcal) };
  });
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const save = async () => {
    setBusy(true);
    const ok = await useSupplements.getState().edit(supplement.id, {
      dose: dose.trim() || null,
      timeOfDay: time,
      ...(canFeed(supplement.kind) ? readValues(values.protein, values.kcal) : {}),
    });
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
          hint={reference}
          placeholder={t('supplements.dosePlaceholder')}
          value={dose}
          onChangeText={(v) => {
            setDose(v.slice(0, 40));
            // whey : les valeurs suivent la dose, à corriger avec celles du pot
            const next = whey ? wheyValues(v) : null;
            if (next) setValues({ protein: show(next.protein), kcal: show(next.kcal) });
          }}
          maxLength={40}
        />
        {canFeed(supplement.kind) ? (
          <ValueFields protein={values.protein} kcal={values.kcal} onChange={(protein, kcal) => setValues({ protein, kcal })} />
        ) : null}
        <Choices
          label={t('supplements.when')}
          items={TIMES_OF_DAY.map((x) => ({ key: x, label: t(`supplements.times.${x}`) }))}
          selected={(x) => x === time}
          onSelect={setTime}
        />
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
  list: { borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, marginRight: -10 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
  values: { gap: Spacing.two },
  pair: { flexDirection: 'row', gap: Spacing.two },
  sheetBody: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
});
