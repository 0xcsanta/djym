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
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { fetchAllWorkouts } from '@/lib/feed';
import { fetchMeasurements } from '@/lib/body';
import { usePrefs } from '@/lib/prefs';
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

/** Exporte les séances (une ligne par série) et les mensurations. Renvoie false si la lecture échoue. */
export async function exportData(): Promise<boolean> {
  const [workouts, measurements] = await Promise.all([fetchAllWorkouts(), fetchMeasurements()]);
  if (!workouts || !measurements) return false;
  const lib = new Map(useExerciseLibrary.getState().exercises.map((e) => [e.id, e]));
  const lang = i18n.language;
  const day = new Date().toISOString().slice(0, 10);
  // dans l'unité choisie, écrite dans le nom des colonnes
  const unit = currentUnit();
  const size = lengthUnit(unit);
  const weight = (kg: number | null) => (kg === null ? null : toUnit(kg, unit));
  const length = (cm: number | null) => (cm === null ? null : toLength(cm, unit));

  const rows: (string | number | null)[][] = [
    ['started_at', 'ended_at', 'workout', 'exercise', 'set', 'set_type', `weight_${unit}`, 'reps', 'duration_seconds', 'distance_m'],
  ];
  for (const w of workouts)
    for (const ex of w.workout_exercises) {
      const e = lib.get(ex.exercise_id);
      ex.sets.forEach((s, i) =>
        rows.push([
          w.started_at,
          w.ended_at,
          w.name,
          e ? exerciseName(e, lang) : ex.exercise_id,
          i + 1,
          s.set_type,
          weight(s.weight_kg),
          s.reps,
          s.duration_seconds,
          s.distance_m,
        ]),
      );
    }
  await deliver(`djym-workouts-${day}.csv`, csv(rows));

  if (measurements.length) {
    const body: (string | number | null)[][] = [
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
    ];
    await deliver(`djym-body-${day}.csv`, csv(body));
  }

  // profil de départ et compléments (avec l'historique des cases cochées)
  const [profile, supplements, logs] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'display_name, language, weight_unit, training_goal, experience, days_per_week, equipment, sex, birth_year, height_cm, ' +
          'health_consent_at, terms_accepted_at, reminders_enabled, reminder_time',
      )
      .maybeSingle(),
    supabase.from('supplements').select('id, kind, name, dose, time_of_day'),
    supabase.from('supplement_logs').select('supplement_id, taken_on').order('taken_on'),
  ]);
  if (profile.data) {
    const { height_cm, ...rest } = profile.data as unknown as Record<string, string | number | boolean | null>;
    const p = { ...rest, [`height_${size}`]: length(height_cm as number | null) };
    const keys = Object.keys(p);
    await deliver(`djym-profile-${day}.csv`, csv([keys, keys.map((k) => (p[k] === null ? null : String(p[k])))]));
  }
  if (supplements.data?.length) {
    const byId = new Map(supplements.data.map((x) => [x.id, x]));
    const rows: (string | number | null)[][] = [['supplement', 'dose', 'time_of_day', 'taken_on']];
    for (const x of supplements.data) rows.push([x.name ?? x.kind, x.dose, x.time_of_day, null]);
    for (const l of logs.data ?? []) {
      const x = byId.get(l.supplement_id);
      rows.push([x ? (x.name ?? x.kind) : l.supplement_id, x?.dose ?? null, x?.time_of_day ?? null, l.taken_on]);
    }
    await deliver(`djym-supplements-${day}.csv`, csv(rows));
  }

  const opinion = await supabase.from('feedback').select('created_at, rating, message, workouts').maybeSingle();
  if (opinion.data) {
    const { created_at, rating, message, workouts: count } = opinion.data;
    await deliver(`djym-feedback-${day}.csv`, csv([['created_at', 'rating', 'message', 'workouts'], [created_at, rating, message, count]]));
  }

  // journal alimentaire (par pages de 1000 lignes, la limite d'une requête)
  const meals: (string | number | null)[][] = [
    ['eaten_on', 'meal', 'name', 'grams', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'source', 'ciqual_code', 'barcode'],
  ];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('meal_entries')
      .select('eaten_on, meal, name, grams, kcal, protein, carbs, fat, source, food_code, barcode')
      .order('eaten_on')
      .order('created_at')
      .range(from, from + 999);
    if (error || !data?.length) break;
    for (const m of data) meals.push([m.eaten_on, m.meal, m.name, m.grams, m.kcal, m.protein, m.carbs, m.fat, m.source, m.food_code, m.barcode]);
    if (data.length < 1000) break;
  }
  if (meals.length > 1) await deliver(`djym-nutrition-${day}.csv`, csv(meals));

  // recettes : une ligne par ingrédient
  const { data: recipes } = await supabase.from('recipes').select('name, items, cooked_grams').order('name');
  if (recipes?.length) {
    const rows: (string | number | null)[][] = [
      ['recipe', 'cooked_grams', 'ingredient', 'grams', 'kcal_100g', 'protein_100g', 'carbs_100g', 'fat_100g'],
    ];
    for (const r of recipes)
      for (const it of r.items as { name: string; grams: number; kcal: number; protein: number; carbs: number; fat: number }[])
        rows.push([r.name, r.cooked_grams, it.name, it.grams, it.kcal, it.protein, it.carbs, it.fat]);
    await deliver(`djym-recipes-${day}.csv`, csv(rows));
  }
  return true;
}
