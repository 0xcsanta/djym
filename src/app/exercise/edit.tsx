import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import {
  deleteCustomExercise,
  EQUIPMENT_LIST,
  MUSCLE_FILTERS,
  saveCustomExercise,
  TRACKINGS,
  useLibraryExercise,
  type CustomExerciseInput,
} from '@/lib/exercises';

/** Création (sans id) ou modification (avec ?id=) d'un exercice perso. */
export default function ExerciseEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useLibraryExercise(id);
  // seule la personne qui l'a créé peut modifier un exercice
  const editable = !id || (existing && existing.owner_id);
  if (id && !editable) return <Gone />;
  return <Form key={id ?? 'new'} id={id} />;
}

function Form({ id }: { id?: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const existing = useLibraryExercise(id);
  const [form, setForm] = useState<CustomExerciseInput>(() => ({
    name: existing?.name_fr ?? '',
    primary_muscle: existing?.primary_muscle ?? 'chest',
    secondary_muscles: existing?.secondary_muscles ?? [],
    equipment: existing?.equipment ?? 'barbell',
    tracking: existing?.tracking ?? 'weight_reps',
  }));
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const leave = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/train', params: { section: 'exercises' } }));

  const save = async () => {
    if (!userId) return;
    if (!form.name.trim()) {
      setNameError(t('exercises.form.nameRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    const res = await saveCustomExercise(userId, form, id);
    setSaving(false);
    if (!res.ok) {
      setError(t(res.offline ? 'exercises.form.offline' : 'exercises.form.error'));
      return;
    }
    if (id) leave();
    else router.replace({ pathname: '/exercise/[id]', params: { id: res.exercise.id } });
  };

  const remove = async () => {
    if (!id) return;
    setConfirmDelete(false);
    setSaving(true);
    const res = await deleteCustomExercise(id);
    setSaving(false);
    if (res === 'ok') router.replace({ pathname: '/train', params: { section: 'exercises' } });
    else setError(t(res === 'used' ? 'exercises.form.used' : 'exercises.form.error'));
  };

  const toggleSecondary = (m: string) =>
    setForm((f) => ({
      ...f,
      secondary_muscles: f.secondary_muscles.includes(m)
        ? f.secondary_muscles.filter((x) => x !== m)
        : [...f.secondary_muscles, m],
    }));

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: theme.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two, backgroundColor: theme.surface, borderBottomColor: theme.line }]}>
        <View style={styles.headerInner}>
          <Pressable onPress={leave} hitSlop={8} accessibilityRole="button" style={styles.headerBtn}>
            <Text variant="bodyStrong" tone="accentText">
              {t('workout.cancel')}
            </Text>
          </Pressable>
          <Text variant="bodyStrong" style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">
            {id ? t('exercises.form.editTitle') : t('exercises.form.newTitle')}
          </Text>
          <Pressable
            onPress={save}
            disabled={saving}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ busy: saving }}
            style={[styles.headerBtn, styles.headerRight]}>
            {saving ? (
              <ActivityIndicator color={theme.accentText} />
            ) : (
              <Text variant="bodyStrong" style={{ color: theme.accentText, fontFamily: Fonts.bold }}>
                {t('exercises.form.save')}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        <TextField
          label={t('exercises.form.name')}
          placeholder={t('exercises.form.namePlaceholder')}
          value={form.name}
          onChangeText={(name) => {
            setForm((f) => ({ ...f, name: name.slice(0, 80) }));
            setNameError(null);
          }}
          maxLength={80}
          error={nameError}
        />

        {error ? (
          <Text tone="danger" variant="label" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        <Group label={t('exercises.form.tracking')}>
          {TRACKINGS.map((tr) => (
            <Chip
              key={tr}
              label={t(`exercises.form.trackings.${tr}`)}
              on={form.tracking === tr}
              onPress={() => setForm((f) => ({ ...f, tracking: tr }))}
            />
          ))}
        </Group>

        <Group label={t('exercises.form.equipment')}>
          {EQUIPMENT_LIST.map((e) => (
            <Chip key={e} label={t(`equipment.${e}`)} on={form.equipment === e} onPress={() => setForm((f) => ({ ...f, equipment: e }))} />
          ))}
        </Group>

        <Group label={t('exercises.form.primary')}>
          {MUSCLE_FILTERS.map((m) => (
            <Chip
              key={m}
              label={t(`muscles.${m}`)}
              on={form.primary_muscle === m}
              onPress={() =>
                setForm((f) => ({ ...f, primary_muscle: m, secondary_muscles: f.secondary_muscles.filter((x) => x !== m) }))
              }
            />
          ))}
        </Group>

        <Group label={t('exercises.form.secondary')}>
          {MUSCLE_FILTERS.filter((m) => m !== form.primary_muscle).map((m) => (
            <Chip
              key={m}
              label={t(`muscles.${m}`)}
              on={form.secondary_muscles.includes(m)}
              multi
              onPress={() => toggleSecondary(m)}
            />
          ))}
        </Group>

        {id ? (
          <View style={styles.delete}>
            <Button variant="ghost" label={t('exercises.form.delete')} onPress={() => setConfirmDelete(true)} />
          </View>
        ) : null}
      </ScrollView>

      <Sheet
        visible={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t('exercises.form.deleteTitle', { name: form.name.trim() })}>
        <Text tone="ink2" style={styles.sheetBody}>
          {t('exercises.form.deleteBody')}
        </Text>
        <SheetAction label={t('exercises.form.delete')} icon="trash-outline" danger onPress={remove} />
        <SheetAction label={t('workout.cancel')} onPress={() => setConfirmDelete(false)} />
      </Sheet>
    </KeyboardAvoidingView>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text variant="label" tone="ink2">
        {label}
      </Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

function Chip({ label, on, onPress, multi }: { label: string; on: boolean; onPress: () => void; multi?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: on } : { selected: on }}
      style={[styles.chip, { backgroundColor: on ? theme.ink : theme.surface2 }]}>
      <Text variant="label" style={{ color: on ? theme.bg : theme.ink, fontFamily: Fonts.semibold }}>
        {label}
      </Text>
    </Pressable>
  );
}

function Gone() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  return (
    <View style={[styles.flex, styles.centered, { backgroundColor: theme.bg }]}>
      <Text tone="ink2">{t('exercises.detail.notFound')}</Text>
      <Button variant="secondary" label={t('exercises.detail.back')} onPress={() => router.replace({ pathname: '/train', params: { section: 'exercises' } })} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  header: { borderBottomWidth: 1 },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget + 8,
    paddingHorizontal: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  headerBtn: { minWidth: 96, minHeight: TouchTarget, justifyContent: 'center', paddingHorizontal: Spacing.two },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three, gap: Spacing.four },
  group: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: Radius.pill, justifyContent: 'center' },
  delete: { alignItems: 'center' },
  sheetBody: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
