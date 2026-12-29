import { APP_VERSION } from '.';

test('the shown version is the one in package.json', () => {
  expect(APP_VERSION).toBe(require('../../package.json').version);
});
