import { toOklch } from './oklch.js';

// Brand role selections from Adobe Explore and Coolors Trending. Preserve
// hue intervals when adapting the swatches to a new seed and UI contrast.
export const designPresets = {
  garnet: { name: 'Garnet & Clay', colors: ['#a60321', '#8c5c32', '#d97b66'] },
  pulse: { name: 'Studio Pulse', colors: ['#fa0080', '#00ddfa', '#fadd00'] },
  coast: { name: 'Pacific Coast', colors: ['#264653', '#2a9d8f', '#e76f51'] },
  grove: { name: 'Olive Grove', colors: ['#606c38', '#283618', '#bc6c25'] },
  dusk: { name: 'Digital Dusk', colors: ['#355070', '#6d597a', '#e56b6f'] },
  marine: { name: 'Marine & Signal', colors: ['#003049', '#669bbc', '#c1121f'] },
} as const;

export function presetFor(mode: string) {
  return Object.hasOwn(designPresets, mode) ? designPresets[mode as keyof typeof designPresets] : undefined;
}

export const HARMONY_HUE_OFFSETS: Record<string, number[]> = {
  monochrome: [0, 0, 0, 0, 0],
  analogous: [0, 30, -30, 15, -15],
  complementary: [0, 180, 30, 210, -30],
  'split-complementary': [0, 150, 210, 30, 180],
  triadic: [0, 120, 240, 60, 180],
  tetradic: [0, 90, 180, 270, 45],
  compound: [0, 165, 180, 195, 30],
  'triadic-split': [0, 120, 150, 240, 270],
};

for (const [mode, { colors }] of Object.entries(designPresets)) {
  const [p, s, a] = colors.map(hex => toOklch(hex).H);
  HARMONY_HUE_OFFSETS[mode] = [0, s-p, a-p];
}
