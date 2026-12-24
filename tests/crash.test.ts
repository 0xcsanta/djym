import { isMissingFile, mayReload } from '@/lib/crash';

test('un fichier de page disparu est reconnu, une autre erreur non', () => {
  const missing = Object.assign(new Error('Loading module https://djym.app/_expo/a.js failed.\n(error: x)'), { name: 'AsyncRequireError' });
  expect(isMissingFile(missing)).toBe(true);
  expect(isMissingFile(new Error('Loading module /a.js failed.'))).toBe(true);
  expect(isMissingFile(new TypeError('undefined is not an object'))).toBe(false);
  expect(isMissingFile(null)).toBe(false);
});

test('un seul rechargement automatique toutes les 30 s', () => {
  expect(mayReload(null, 1_000_000)).toBe(true);
  expect(mayReload('995000', 1_000_000)).toBe(false);
  expect(mayReload('900000', 1_000_000)).toBe(true);
});
