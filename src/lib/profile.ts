/**
 * Profil (nom affiché, photo, langue), totaux du profil, export des données et suppression du compte.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform, Share } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import i18n, { type Language } from '@/i18n';
import { localDay } from '@/lib/day';
import { ensureExercises, exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { fetchAllWorkouts } from '@/lib/feed';
import { fetchMeasurements } from '@/lib/body';
import { usePrefs } from '@/lib/prefs';
import { fetchRoutines } from '@/lib/routines';
import { supabase } from '@/lib/supabase';
import { currentUnit, lengthUnit, toLength, toUnit, type WeightUnit } from '@/lib/units';

type ProfileState = {
  userId: string | null;
  displayName: string;
  /** chemin de la photo dans le bucket privé "avatars" (<user id>/<horodatage>.jpg) */
  avatarPath: string | null;
  /** lien temporaire signé vers la photo, et sa date d'expiration (ms) */
  avatarUrl: string | null;
  avatarExpires: number;
  load: (userId: string) => Promise<void>;
  setDisplayName: (userId: string, name: string) => Promise<boolean>;
  setAvatar: (userId: string, path: string | null) => Promise<boolean>;
};

const AVATAR_BUCKET = 'avatars';
const SIGNED_TTL = 7 * 24 * 3600; // 7 jours

async function signAvatar(path: string): Promise<{ url: string; expires: number } | null> {
  const { data, error } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrl(path, SIGNED_TTL);
  if (error || !data) return null;
  return { url: data.signedUrl, expires: Date.now() + (SIGNED_TTL - 3600) * 1000 };
}

export const useProfile = create<ProfileState>()(
  persist(
    (set, get) => ({
      userId: null,
      displayName: '',
      avatarPath: null,
      avatarUrl: null,
      avatarExpires: 0,
      load: async (userId) => {
        if (get().userId !== userId)
          set({ userId, displayName: '', avatarPath: null, avatarUrl: null, avatarExpires: 0 });
        const { data } = await supabase
          .from('profiles')
          .select('display_name, avatar_path, weight_unit')
          .eq('id', userId)
          .maybeSingle();
        if (!data) return;
        const { unitPendingFor, weightUnit } = usePrefs.getState();
        if (unitPendingFor === userId) void setWeightUnit(userId, weightUnit);
        else usePrefs.setState({ weightUnit: data.weight_unit === 'lb' ? 'lb' : 'kg' });
        const path: string | null = data.avatar_path ?? null;
        set({ displayName: data.display_name ?? '' });
        if (!path) {
          set({ avatarPath: null, avatarUrl: null, avatarExpires: 0 });
        } else if (path !== get().avatarPath || !get().avatarUrl || Date.now() > get().avatarExpires) {
          const signed = await signAvatar(path);
          if (signed) set({ avatarPath: path, avatarUrl: signed.url, avatarExpires: signed.expires });
        }
      },
      setDisplayName: async (userId, name) => {
        const clean = name.trim().slice(0, 50);
        const { error } = await supabase
          .from('profiles')
          .update({ display_name: clean || null })
          .eq('id', userId);
        if (error) return false;
        set({ userId, displayName: clean });
        return true;
      },
      setAvatar: async (userId, path) => {
        const previous = get().avatarPath;
        const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);
        if (error) return false;
        if (path) {
          const signed = await signAvatar(path);
          set({ userId, avatarPath: path, avatarUrl: signed?.url ?? null, avatarExpires: signed?.expires ?? 0 });
        } else {
          set({ userId, avatarPath: null, avatarUrl: null, avatarExpires: 0 });
        }
        // l'ancienne photo ne sert plus : on l'efface du stockage
        if (previous && previous !== path) await supabase.storage.from(AVATAR_BUCKET).remove([previous]);
        return true;
      },
    }),
    {
      name: 'djym-profile',
      version: 2,
      // v2 : ajout de la photo ; on garde le reste, la photo est rechargée depuis la base
      migrate: (old) => ({ ...(old as object), avatarPath: null, avatarUrl: null, avatarExpires: 0 }) as ProfileState,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, displayName, avatarPath, avatarUrl, avatarExpires }) => ({
        userId,
        displayName,
        avatarPath,
        avatarUrl,
        avatarExpires,
      }),
    },
  ),
);

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/**
 * Choisir une photo dans la galerie, la recadrer en carré 400 × 400 (JPEG léger),
 * l'envoyer dans le dossier privé de l'utilisateur et l'enregistrer sur le profil.
 */
export async function pickAvatar(userId: string): Promise<'ok' | 'cancel' | 'error'> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (res.canceled || !res.assets?.[0]) return 'cancel';
  const asset = res.assets[0];
  try {
    const ctx = ImageManipulator.manipulate(asset.uri);
    const { width, height } = asset;
    if (width && height && width !== height) {
      const side = Math.min(width, height);
      ctx.crop({ originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side });
    }
    ctx.resize({ width: 400, height: 400 });
    const image = await ctx.renderAsync();
    const out = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.82, base64: true });
    if (!out.base64) return 'error';
    const path = `${userId}/${Date.now()}.jpg`;
    const { error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(path, base64ToBytes(out.base64), { contentType: 'image/jpeg', upsert: false });
    if (error) return 'error';
    const ok = await useProfile.getState().setAvatar(userId, path);
    if (!ok) {
      await supabase.storage.from(AVATAR_BUCKET).remove([path]);
      return 'error';
    }
    return 'ok';
  } catch {
    return 'error';
  }
}

export async function removeAvatar(userId: string): Promise<boolean> {
  return useProfile.getState().setAvatar(userId, null);
}

/** Change la langue de l'app, la garde sur l'appareil et dans le profil (langue des emails). */
export async function setLanguage(userId: string | undefined, lang: Language) {
  usePrefs.getState().setLanguage(lang);
  await i18n.changeLanguage(lang);
  if (userId) await supabase.from('profiles').update({ language: lang }).eq('id', userId);
}

/** Change l'unité des poids, sur l'appareil puis dans le profil. Hors ligne, l'envoi est repris au prochain chargement du profil. */
export async function setWeightUnit(userId: string | undefined, unit: WeightUnit) {
  usePrefs.setState({ weightUnit: unit, unitPendingFor: userId ?? null });
  if (!userId) return;
  const { error } = await supabase.from('profiles').update({ weight_unit: unit }).eq('id', userId);
  if (!error && currentUnit() === unit) usePrefs.setState({ unitPendingFor: null });
}

export type ProfileStats = { workouts: number; volumeKg: number; minutes: number; firstWorkout: string | null };

export async function fetchProfileStats(): Promise<ProfileStats | null> {
  const { data, error } = await supabase.rpc('profile_stats');
  const row = (data as { workouts: number; volume_kg: number; minutes: number; first_workout: string | null }[] | null)?.[0];
  if (error || !row) return null;
  return {
    workouts: Number(row.workouts),
    volumeKg: Number(row.volume_kg),
    minutes: Number(row.minutes),
    firstWorkout: row.first_workout,
  };
}

/** Supprime le compte et toutes ses données (fonction serveur delete-account), puis déconnecte. */
export async function deleteAccount(): Promise<boolean> {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) return false;
  await supabase.auth.signOut();
  return true;
}

// ---------------------------------------------------------------------------
// Export CSV (droit à la portabilité)
// ---------------------------------------------------------------------------

function csv(rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\n');
}

async function deliver(filename: string, content: string) {
  if (Platform.OS === 'web') {
    // BOM : Excel lit correctement les accents
    const blob = new Blob(['﻿' + content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else {
    await Share.share({ title: filename, message: content });
  }
}

const PAGE = 1000;

/** Toutes les lignes d'une requête, par pages de 1000 (la limite d'une réponse). Null si une page n'arrive pas. */
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[] | null> {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error || !data) return null;
    all.push(...(data as T[]));
    if ((data as T[]).length < PAGE) return all;
  }
}

type SupplementRow = { id: string; kind: string; name: string | null; dose: string | null; time_of_day: string };
type LogRow = { supplement_id: string; taken_on: string };
type MealRow = {
  eaten_on: string;
  meal: string;
  name: string;
  grams: number | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: string;
  food_code: string | null;
  barcode: string | null;
};
type RecipeRow = {
  name: string;
  cooked_grams: number | null;
  items: { name: string; grams: number; kcal: number; protein: number; carbs: number; fat: number }[];
};
type Cells = (string | number | null)[][];

/**
 * Exporte toutes les données en CSV. Tout est lu avant de donner le premier fichier : si une lecture échoue,
 * renvoie false sans laisser croire que l'export est complet.
 */
export async function exportData(): Promise<boolean> {
  const [workouts, measurements, profile, supplements, logs, opinion, meals, recipes, plans] = await Promise.all([
    fetchAllWorkouts(),
    fetchMeasurements(),
    supabase
      .from('profiles')
      .select(
        'display_name, language, weight_unit, training_goal, experience, days_per_week, equipment, sex, birth_year, height_cm, ' +
          'health_consent_at, terms_accepted_at, reminders_enabled, reminder_time',
      )
      .maybeSingle(),
    fetchAll<SupplementRow>((from, to) =>
      supabase.from('supplements').select('id, kind, name, dose, time_of_day').order('id').range(from, to),
    ),
    fetchAll<LogRow>((from, to) =>
      supabase.from('supplement_logs').select('supplement_id, taken_on').order('taken_on').order('supplement_id').range(from, to),
    ),
    supabase.from('feedback').select('created_at, rating, message, workouts').maybeSingle(),
    fetchAll<MealRow>((from, to) =>
      supabase
        .from('meal_entries')
        .select('eaten_on, meal, name, grams, kcal, protein, carbs, fat, source, food_code, barcode')
        .order('eaten_on')
        .order('created_at')
        .order('id')
        .range(from, to),
    ),
    fetchAll<RecipeRow>((from, to) => supabase.from('recipes').select('name, items, cooked_grams').order('name').order('id').range(from, to)),
    fetchRoutines(),
  ]);
  if (!workouts || !measurements || profile.error || !supplements || !logs || opinion.error || !meals || !recipes || !plans) return false;
  await ensureExercises([
    ...workouts.flatMap((w) => w.workout_exercises.map((ex) => ex.exercise_id)),
    ...plans.routines.flatMap((r) => r.exercises.map((ex) => ex.exerciseId)),
  ]);

  const files: { name: string; rows: Cells }[] = [];
  const lib = new Map(useExerciseLibrary.getState().exercises.map((e) => [e.id, e]));
  const lang = i18n.language;
  // dans l'unité choisie, écrite dans le nom des colonnes
  const unit = currentUnit();
  const size = lengthUnit(unit);
  const weight = (kg: number | null) => (kg === null ? null : toUnit(kg, unit));
  const nameOf = (id: string) => {
    const e = lib.get(id);
    return e ? exerciseName(e, lang) : id;
  };
  const length = (cm: number | null) => (cm === null ? null : toLength(cm, unit));

  const sets: Cells = [
    ['started_at', 'ended_at', 'workout', 'exercise', 'set', 'set_type', `weight_${unit}`, 'reps', 'duration_seconds', 'distance_m', 'superset', 'exercise_notes', 'workout_notes'],
  ];
  for (const w of workouts)
    for (const ex of w.workout_exercises)
      ex.sets.forEach((s, i) =>
        sets.push([
          w.started_at,
          w.ended_at,
          w.name,
          nameOf(ex.exercise_id),
          i + 1,
          s.set_type,
          weight(s.weight_kg),
          s.reps,
          s.duration_seconds,
          s.distance_m,
          ex.superset_group,
          ex.notes,
          w.notes,
        ]),
      );
  files.push({ name: 'workouts', rows: sets });

  // routines : une ligne par série prévue, et au moins une ligne par routine et par exercice
  if (plans.routines.length) {
    const folderOf = new Map(plans.folders.map((f) => [f.id, f.name]));
    const rows: Cells = [
      ['folder', 'routine', 'routine_notes', 'exercise', 'exercise_notes', 'superset', 'set', 'set_type', `weight_${unit}`, 'reps', 'duration_seconds', 'rest_seconds'],
    ];
    for (const r of plans.routines) {
      const head = [(r.folderId && folderOf.get(r.folderId)) || null, r.name, r.notes];
      if (!r.exercises.length) rows.push(head);
      for (const ex of r.exercises) {
        const line = [...head, nameOf(ex.exerciseId), ex.notes, ex.superset ?? null];
        if (!ex.sets.length) rows.push([...line, null, null, null, null, null, ex.restSeconds]);
        ex.sets.forEach((s, i) => rows.push([...line, i + 1, s.type, weight(s.weight), s.reps, s.seconds, s.rest ?? ex.restSeconds]));
      }
    }
    files.push({ name: 'routines', rows });
  }

  if (measurements.length)
    files.push({
      name: 'body',
      rows: [
        ['measured_on', `weight_${unit}`, 'body_fat_pct', `waist_${size}`, `chest_${size}`, `arm_${size}`, `thigh_${size}`, 'notes'],
        ...measurements.map((m) => [
          m.measured_on,
          weight(m.weight_kg),
          m.body_fat_pct,
          length(m.waist_cm),
          length(m.chest_cm),
          length(m.arm_cm),
          length(m.thigh_cm),
          m.notes,
        ]),
      ],
    });

  if (profile.data) {
    const { height_cm, ...rest } = profile.data as unknown as Record<string, string | number | boolean | null>;
    const p = { ...rest, [`height_${size}`]: length(height_cm as number | null) };
    const keys = Object.keys(p);
    files.push({ name: 'profile', rows: [keys, keys.map((k) => (p[k] === null ? null : String(p[k])))] });
  }

  // compléments, avec l'historique des cases cochées
  if (supplements.length) {
    const byId = new Map(supplements.map((x) => [x.id, x]));
    const rows: Cells = [['supplement', 'dose', 'time_of_day', 'taken_on']];
    for (const x of supplements) rows.push([x.name ?? x.kind, x.dose, x.time_of_day, null]);
    for (const l of logs) {
      const x = byId.get(l.supplement_id);
      rows.push([x ? (x.name ?? x.kind) : l.supplement_id, x?.dose ?? null, x?.time_of_day ?? null, l.taken_on]);
    }
    files.push({ name: 'supplements', rows });
  }

  if (opinion.data) {
    const { created_at, rating, message, workouts: count } = opinion.data;
    files.push({ name: 'feedback', rows: [['created_at', 'rating', 'message', 'workouts'], [created_at, rating, message, count]] });
  }

  if (meals.length)
    files.push({
      name: 'nutrition',
      rows: [
        ['eaten_on', 'meal', 'name', 'grams', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'source', 'ciqual_code', 'barcode'],
        ...meals.map((m) => [m.eaten_on, m.meal, m.name, m.grams, m.kcal, m.protein, m.carbs, m.fat, m.source, m.food_code, m.barcode]),
      ],
    });

  // recettes : une ligne par ingrédient
  if (recipes.length)
    files.push({
      name: 'recipes',
      rows: [
        ['recipe', 'cooked_grams', 'ingredient', 'grams', 'kcal_100g', 'protein_100g', 'carbs_100g', 'fat_100g'],
        ...recipes.flatMap((r) => r.items.map((it) => [r.name, r.cooked_grams, it.name, it.grams, it.kcal, it.protein, it.carbs, it.fat])),
      ],
    });

  const day = localDay();
  for (const f of files) await deliver(`djym-${f.name}-${day}.csv`, csv(f.rows));
  return true;
}
