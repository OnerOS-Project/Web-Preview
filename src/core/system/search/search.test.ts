import { searchSettings } from './searchRegistry';
import { searchSystem } from './search.utils';
import { searchApps } from '../../apps';

test('apps are found by name and description', () => {
  expect(searchApps('MPLAY').map(a => a.id)).toEqual(['mplayer']);
  expect(searchApps('dialer').map(a => a.id)).toContain('kdialer');
  expect(searchApps('no such app')).toEqual([]);
});

test('settings are found by keyword, and an empty search finds nothing', () => {
  expect(searchSettings('blur').map(s => s.id)).toContain('glass');
  expect(searchSettings('  ')).toEqual([]);
});

test('a result opens its app', () => {
  const open = jest.fn();
  searchSystem('kdialer', open).find(r => r.type === 'app')!.action();
  expect(open.mock.calls[0][0]).toBe('kdialer');
});
