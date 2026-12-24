import { isIosOutsideSafari } from '@/lib/install';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';

test('Safari sur iPhone et sur iPad : pas de message', () => {
  expect(isIosOutsideSafari(`${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`, 5)).toBe(false);
  expect(isIosOutsideSafari(MAC, 5)).toBe(false);
});

test.each([
  ['Qwant', `${IPHONE} QwantMobile/6.7.6 Mobile/15E148 Safari/605.1.15`],
  ['Chrome', `${IPHONE} CriOS/137.0 Mobile/15E148 Safari/604.1`],
  ['Firefox', `${IPHONE} FxiOS/139.0 Mobile/15E148 Safari/605.1.15`],
  ['Edge', `${IPHONE} Version/18.0 EdgiOS/137.0 Mobile/15E148 Safari/604.1`],
  ['DuckDuckGo', `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1 Ddg/18.5`],
  ['Instagram', `${IPHONE} Mobile/15E148 Instagram 380.0`],
])('%s sur iPhone : message', (_name, ua) => {
  expect(isIosOutsideSafari(ua, 5)).toBe(true);
});

test('Mac et Android : pas de message', () => {
  expect(isIosOutsideSafari(MAC, 0)).toBe(false);
  expect(isIosOutsideSafari('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0 Mobile Safari/537.36', 5)).toBe(false);
});
