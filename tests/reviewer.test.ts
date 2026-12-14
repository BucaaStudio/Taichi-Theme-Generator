import { it, expect } from '@jest/globals';
import { generateWithControls } from '../utils/themeControls';
import { reviewPalette } from '../review/reviewer';

it('scores final tokens independently and explains lost points', () => {
  const theme = generateWithControls('triadic', '#007766', {});
  const before = JSON.stringify(theme);
  const baseline = reviewPalette(theme);
  expect(JSON.stringify(theme)).toBe(before);
  const broken = reviewPalette({
    dark: theme.dark,
    light: { ...theme.light, secondary: theme.light.primary, text: theme.light.bg },
  });
  expect(broken.dark).toEqual(baseline.dark);
  expect(broken.score).toBeLessThan(baseline.score);
  expect(broken.light.findings.map(f => f.category)).toEqual(
    expect.arrayContaining(['Legibility', 'Separation']));
  expect(broken.light.score + broken.light.findings.reduce((n,f) => n+f.loss,0)).toBe(100);
});

it('separates visual reference fit from UI contrast', () => {
  const pair = generateWithControls('grove', undefined, {});
  const before = reviewPalette(pair).light;
  const after = reviewPalette({ ...pair, light: { ...pair.light, text: pair.light.bg } }).light;
  expect(after.reference).toBe(before.reference);
  expect(after.usability).toBeLessThan(before.usability);
  expect(after.score).toBe(after.reference + after.usability);
});
