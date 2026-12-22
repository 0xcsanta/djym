import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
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
  const [more, setMore] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const leave = useBack('/exercises');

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
    if (res === 'ok') router.replace('/exercises');
    else setError(t(res === 'used' ? 'exercises.form.used' : 'exercises.form.error'));
  };

  const toggleSecondary = (m: string) =>
    setForm((f) => ({
      ...f,
      secondary_muscles: f.secondary_muscles.includes(m) ? f.secondary_muscles.filter((x) => x !== m) : [...f.secondary_muscles, m],
    }));

  const muscles = MUSCLE_FILTERS.map((m) => ({ key: m as string, label: t(`muscles.${m}`) }));

  return (
    <>
      <Page
        title={id ? t('exercises.form.editTitle') : t('exercises.form.newTitle')}
        onBack={leave}
        footer={
          <>
            {error ? (
              <Text tone="danger" variant="label" accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
            <Button label={t('exercises.form.save')} loading={saving} onPress={save} />
          </>
        }>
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
        <Choices
          label={t('exercises.form.primary')}
          items={muscles}
          selected={(m) => form.primary_muscle === m}
          onSelect={(m) => setForm((f) => ({ ...f, primary_muscle: m, secondary_muscles: f.secondary_muscles.filter((x) => x !== m) }))}
        />
        <Choices
          label={t('exercises.form.equipment')}
          items={EQUIPMENT_LIST.map((e) => ({ key: e as string, label: t(`equipment.${e}`) }))}
          selected={(e) => form.equipment === e}
          onSelect={(equipment) => setForm((f) => ({ ...f, equipment }))}
        />
        <Choices
          label={t('exercises.form.tracking')}
          items={TRACKINGS.map((tr) => ({ key: tr, label: t(`exercises.form.trackings.${tr}`) }))}
          selected={(tr) => form.tracking === tr}
          onSelect={(tracking) => setForm((f) => ({ ...f, tracking }))}
        />
        {more || form.secondary_muscles.length ? (
          <Choices
            label={t('exercises.form.secondary')}
            items={muscles.filter((m) => m.key !== form.primary_muscle)}
            selected={(m) => form.secondary_muscles.includes(m)}
            multi
            onSelect={toggleSecondary}
          />
        ) : (
          <Rows>
            <Row label={t('exercises.form.secondary')} onPress={() => setMore(true)} />
          </Rows>
        )}
        {id ? <Button variant="ghost" label={t('exercises.form.delete')} onPress={() => setConfirmDelete(true)} /> : null}
      </Page>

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
    </>
  );
}

function Gone() {
  const { t } = useTranslation();
  const back = useBack('/exercises');
  return (
    <Page onBack={back}>
      <Text tone="ink2">{t('exercises.detail.notFound')}</Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  sheetBody: { paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
});
