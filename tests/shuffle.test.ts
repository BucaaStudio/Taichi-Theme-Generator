import { expect, it } from '@jest/globals';
import type { DesignOptions } from '../types';
import { generateWithControls, randomizeAdjustments, resolveLevels } from '../utils/themeControls';
import { contrastRatio } from '../utils/contrast';
import { toOklch } from '../utils/oklch';
import { scorePalette } from '../utils/scoringEngine';

const options: DesignOptions = {
  radius: 3, borderWidth: 1, gradients: false, shadowStrength: 3, shadowOpacity: 15,
  splitAdjustments: false, darkFirst: false,
  contrastLevel: 0, saturationLevel: 0, brightnessLevel: 0,
  lightSaturationLevel: -3, lightContrastLevel: 0, lightBrightnessLevel: 0,
  darkSaturationLevel: 5, darkContrastLevel: 0, darkBrightnessLevel: 0,
};

it('preserves locked split values and keeps the shared sliders synchronized', () => {
  const split = randomizeAdjustments({ ...options, splitAdjustments: true }, { saturationLevel: true });
  expect(split.lightSaturationLevel).toBe(-3);
  expect(split.darkSaturationLevel).toBe(5);
  const shared = randomizeAdjustments(options, {}, () => 0);
  expect(resolveLevels({ ...shared, splitAdjustments: true })).toEqual(resolveLevels(shared));
});

it('keeps shuffled controls readable in both generation orders', () => {
  for (let i = 0; i < 9; i++) {
    for (const darkFirst of [true, false]) {
      const controls = randomizeAdjustments({ ...options, darkFirst }, {}, () => (i + 0.5)/9);
      const pair = generateWithControls('triadic', '#27638d', controls);
      for (const side of [pair.light, pair.dark]) {
        for (const k of ['bg','card','card2'] as const) {
          expect(contrastRatio(side.text, side[k])).toBeGreaterThanOrEqual(4.5);
        }
        for (const k of ['primary','secondary','accent'] as const) {
          expect(contrastRatio(side[k], side[`${k}Fg`])).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  }
});

it('retains usable source tones in the Dusk preset and distinct values in the classic modes', () => {
  const { light } = generateWithControls('dusk', undefined, {});
  expect(light.primary).toBe('#355070');
  expect(light.secondary).toBe('#6d597a');
  for (const style of ['analogous', 'triadic', 'monochrome'] as const) {
    const pair = generateWithControls(style, '#4560ad', {});
    for (const side of [pair.light, pair.dark]) {
      const tones = [side.primary, side.secondary, side.accent].map(hex => toOklch(hex).L);
      expect(Math.max(...tones) - Math.min(...tones)).toBeGreaterThan(0.07);
    }
  }
});

it('ranks a warning color collision below an otherwise identical palette', () => {
  const { light } = generateWithControls('dusk', undefined, {});
  const hue = toOklch(light.primary).H;
  const collision = { ...light, warn: light.secondary };
  expect(scorePalette(collision, hue, 'dusk').total).toBeLessThan(scorePalette(light, hue, 'dusk').total);
});
