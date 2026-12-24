import { parseCsv, parseDate, parseDuration, parseFile } from '@/lib/import-parse';

const workouts = (text: string, pounds = false) => {
  const f = parseFile(text, pounds);
  if (f.kind !== 'workouts') throw new Error(f.kind);
  return f;
};

test('CSV : guillemets, retour à la ligne dans une case, point-virgule', () => {
  expect(parseCsv('a,b\n"x, ""y""","l1\nl2"\r\n')).toEqual([['a', 'b'], ['x, "y"', 'l1\nl2']]);
  expect(parseCsv('a;b\n1,5;2')).toEqual([['a', 'b'], ['1,5', '2']]);
});

test('dates', () => {
  const at = (s: string) => {
    const d = parseDate(s);
    return d && [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()];
  };
  expect(at('7 Nov 2026, 16:17')).toEqual([2026, 11, 7, 16, 17]);
  expect(at('7 août 2026, 06:05')).toEqual([2026, 8, 7, 6, 5]);
  expect(at('Nov 7, 2026, 4:17 PM')).toEqual([2026, 11, 7, 16, 17]);
  expect(at('2026-11-07 16:17:33')).toEqual([2026, 11, 7, 16, 17]);
  expect(at('31 Feb 2026, 10:00')).toBeNull();
  expect(at('n’importe quoi')).toBeNull();
});

test('durées', () => {
  expect(parseDuration('1h 5m')).toBe(3900);
  expect(parseDuration('01:05:00')).toBe(3900);
  expect(parseDuration('45m')).toBe(2700);
  expect(parseDuration('90')).toBe(90);
});

test('Hevy', () => {
  const f = workouts(
    [
      '"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"',
      '"Push","7 Nov 2026, 16:00","7 Nov 2026, 17:00","","Bench Press (Barbell)",,"serré",0,"warmup",40,10,,,',
      '"Push","7 Nov 2026, 16:00","7 Nov 2026, 17:00","","Bench Press (Barbell)",,"serré",1,"normal",80,8,,,8.5',
      '"Push","7 Nov 2026, 16:00","7 Nov 2026, 17:00","","Plank",0,"",0,"normal",,,,60,',
      '"Push","7 Nov 2026, 16:00","7 Nov 2026, 17:00","","Running",0,"",0,"normal",,,5,1500,',
      '"Push","7 Nov 2026, 16:00","7 Nov 2026, 17:00","","Vide",,"",0,"normal",,,,,',
    ].join('\n'),
  );
  expect(f.source).toBe('hevy');
  expect(f.skippedRows).toBe(1);
  expect(f.workouts).toHaveLength(1);
  const [w] = f.workouts;
  expect(w.end.getTime() - w.start.getTime()).toBe(3600_000);
  expect(w.exercises.map((e) => [e.name, e.superset, e.sets.length])).toEqual([
    ['Bench Press (Barbell)', null, 2],
    ['Plank', 1, 1],
    ['Running', 1, 1],
  ]);
  expect(w.exercises[0].sets[0]).toMatchObject({ type: 'warmup', weight: 40, reps: 10 });
  expect(w.exercises[2].sets[0]).toMatchObject({ meters: 5000, seconds: 1500 });
});

test('Strong sans unité : livres sur demande', () => {
  const text = [
    'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE',
    '2026-11-07 16:00:00,Jambes,1h 5m,Squat (Barbell),W,45,5,0,0,,,',
    '2026-11-07 16:00:00,Jambes,1h 5m,Squat (Barbell),1,225,5,0,0,,,',
    '2026-11-07 16:00:00,Jambes,1h 5m,Squat (Barbell),Rest Timer,0,0,0,90,,,',
  ].join('\n');
  const kg = workouts(text);
  expect(kg.unitUnknown).toBe(true);
  expect(kg.workouts[0].exercises[0].sets.map((s) => [s.type, s.weight])).toEqual([['warmup', 45], ['normal', 225]]);
  expect(workouts(text, true).workouts[0].exercises[0].sets[1].weight).toBe(102.06);
});

test('fichier inconnu', () => {
  expect(parseFile('a,b\n1,2').kind).toBe('unknown');
  expect(parseFile('').kind).toBe('unknown');
});
