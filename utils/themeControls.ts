import type { DesignOptions, GenerationMode, LockedOptions } from '../types.js';
import { generateTheme } from './colorUtils.js';

type Controls = Partial<DesignOptions>;

export function resolveLevels(options: Controls) {
  const { saturationLevel = 0, contrastLevel = 0, brightnessLevel = 0 } = options;
  const shared = { saturation: saturationLevel, contrast: contrastLevel, brightness: brightnessLevel };
  if (!options.splitAdjustments) return { light: shared, dark: shared };
  const side = (name: 'light' | 'dark') => ({
    saturation: options[`${name}SaturationLevel`] ?? shared.saturation,
    contrast: options[`${name}ContrastLevel`] ?? shared.contrast,
    brightness: options[`${name}BrightnessLevel`] ?? shared.brightness,
  });
  return { light: side('light'), dark: side('dark') };
}

export function generateWithControls(
  mode: GenerationMode, seed: string | undefined, options: Controls,
  palette?: string[], source?: 'light' | 'dark'
) {
  const { light, dark } = resolveLevels(options);
  return generateTheme(mode, seed, light.saturation, light.contrast, light.brightness,
    palette, options.darkFirst, dark.saturation, dark.contrast, dark.brightness, source);
}

// Sample coordinated settings for Surprise me. Gamma and contrast compound,
// so reserve extreme settings and low-contrast palettes for manual adjustments.
// Each row pairs light and dark saturation, contrast and brightness.
const looks = [
  [[-1, 0, 0], [-1, 1, 0]],
  [[0, 0, 0], [0, 0, 0]],
  [[1, 0, 0], [0, 0, 0]],
  [[0, 1, 0], [0, 1, 0]],
  [[1, 1, 0], [1, 0, 0]],
  [[2, 1, 0], [1, 1, 0]],
  [[0, 2, 0], [-1, 2, 0]],
  [[1, 0, -1], [1, 1, 0]],
  [[0, 1, 1], [0, 0, 1]],
] as const;

export function randomizeAdjustments(
  options: DesignOptions, locks: LockedOptions, random = Math.random
): DesignOptions {
  const [light, dark] = looks[Math.floor(random() * looks.length)];
  const next = { ...options };
  const controls = [
    ['saturationLevel', 'lightSaturationLevel', 'darkSaturationLevel'],
    ['contrastLevel', 'lightContrastLevel', 'darkContrastLevel'],
    ['brightnessLevel', 'lightBrightnessLevel', 'darkBrightnessLevel'],
  ] as const;
  controls.forEach(([shared, lightKey, darkKey], index) => {
    if (locks[shared]) return;
    if (!options.splitAdjustments) next[shared] = light[index];
    next[lightKey] = light[index];
    next[darkKey] = options.splitAdjustments ? dark[index] : light[index];
  });
  return next;
}
