/** Quelle routine proposer aujourd'hui, et de quand date la dernière fois. */
import type { LoggedWorkout } from '@/lib/feed';
import type { Routine } from '@/lib/routines';

type Pending = { userId: string; payload: Record<string, unknown> };

/** Dernière date (ms) de chaque routine, séances pas encore envoyées comprises. */
export function lastDone(routines: Routine[], workouts: LoggedWorkout[], pending: Pending[], userId: string | undefined): Map<string, number> {
  const out = new Map<string, number>();
  const byName = new Map(routines.map((r) => [r.name.trim().toLowerCase(), r.id]));
  const note = (routineId: unknown, name: unknown, at: unknown) => {
    // séance importée ou libre : rattachée à la routine du même nom
    const id = typeof routineId === 'string' ? routineId : byName.get(String(name).trim().toLowerCase());
    const time = new Date(String(at)).getTime();
    if (id && time > (out.get(id) ?? 0)) out.set(id, time);
  };
  for (const w of workouts) note(w.routine_id, w.name, w.started_at);
  for (const p of pending) if (p.userId === userId) note(p.payload.routine_id, p.payload.name, p.payload.started_at);
  return out;
}

/**
 * La routine à faire ensuite : celle qui attend depuis le plus longtemps. Une routine jamais faite passe
 * devant seulement si elle suit la dernière faite dans la liste (Push, puis Pull, puis Jambes) : une vieille
 * routine laissée de côté n'est pas proposée tous les jours.
 */
export function nextRoutine(routines: Routine[], done: Map<string, number>): Routine | null {
  if (!routines.length) return null;
  const known = routines.filter((r) => done.has(r.id));
  if (!known.length) return routines[0];
  const latest = known.reduce((a, b) => ((done.get(b.id) ?? 0) > (done.get(a.id) ?? 0) ? b : a));
  const after = routines[routines.indexOf(latest) + 1];
  if (after && !done.has(after.id)) return after;
  return known.reduce((a, b) => ((done.get(b.id) ?? 0) < (done.get(a.id) ?? 0) ? b : a));
}

/** Jours entiers écoulés depuis `at` (0 = aujourd'hui, 1 = hier), en jours du calendrier. */
export function daysSince(at: number, now: Date): number {
  const day = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return Math.max(0, day(now) - day(new Date(at)));
}
