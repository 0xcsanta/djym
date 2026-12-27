import { mayUpdate, type Moment } from '@/lib/app-update';

const calm: Moment = { path: '/train', training: false, busy: false, touched: false, hidden: false };

test('la nouvelle version se met en place au retour dans l’app', () => {
  expect(mayUpdate(calm)).toBe(true);
  expect(mayUpdate({ ...calm, path: '/nutrition' })).toBe(true);
  expect(mayUpdate({ ...calm, touched: true, hidden: true })).toBe(true);
});

test('jamais pendant une séance, une saisie ou sur une autre page', () => {
  expect(mayUpdate({ ...calm, training: true })).toBe(false);
  expect(mayUpdate({ ...calm, busy: true })).toBe(false);
  expect(mayUpdate({ ...calm, touched: true })).toBe(false);
  expect(mayUpdate({ ...calm, path: '/workout' })).toBe(false);
  expect(mayUpdate({ ...calm, path: '/onboarding' })).toBe(false);
});
