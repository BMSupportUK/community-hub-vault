const { test, expect } = require('bun:test');
const c = require('../player-controls.cjs');
const { BackupSwitch } = require('../backup-switch.cjs');
test('films start on Stretch and cycle Stretch, Fit, Zoom', () => {
  expect(c.picture(undefined)).toBe('stretch');
  expect(c.nextPicture('stretch')).toBe('fit');
  expect(c.nextPicture('fit')).toBe('zoom');
  expect(c.nextPicture('zoom')).toBe('stretch');
  expect(c.objectFit('stretch')).toBe('fill');
  expect(c.objectFit(null)).toBe('contain');
});
test('films keep their picture through reconnects; live keeps the whole picture', () => {
  const seen = []; const eng = { play: (i, u, o) => seen.push(o.picture) };
  const s = new BackupSwitch(eng, null);
  s.play(0, 'a', { kind: 'film' }); s.play(0, 'a', {}); s.play(1, 'b', { kind: 'live' });
  expect(seen).toEqual(['stretch', 'stretch', null]);
});
