const { test, expect } = require('bun:test');
const { isChristmasIntro, introFilm } = require('../intro-season.cjs');

test('30 November uses the normal intro', () => {
  const date = new Date(2026, 10, 30, 23, 59);
  expect(isChristmasIntro(date)).toBe(false);
  expect(introFilm(date)).toBe('player-intro.mp4');
});

test('1 December uses the Christmas intro', () => {
  expect(introFilm(new Date(2026, 11, 1, 0, 0))).toBe('player-intro-christmas.mp4');
});

test('Christmas Day uses the Christmas intro', () => {
  expect(introFilm(new Date(2026, 11, 25, 23, 59))).toBe('player-intro-christmas.mp4');
});

test('Boxing Day uses the normal intro', () => {
  expect(introFilm(new Date(2026, 11, 26, 0, 0))).toBe('player-intro.mp4');
});

test('Christmas dates repeat every year', () => {
  expect(introFilm(new Date(2031, 11, 25, 12, 0))).toBe('player-intro-christmas.mp4');
  expect(introFilm(new Date(2031, 11, 26, 12, 0))).toBe('player-intro.mp4');
});
