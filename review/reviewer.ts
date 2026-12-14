import { referenceFit } from './referenceFit.js';
import type { ThemeTokens } from '../types.js';
import { deltaE, toOklch } from '../utils/oklch.js';
import { contrastRatio } from '../utils/contrast.js';

const brands = ['primary', 'secondary', 'accent'] as const;
const states = ['good', 'warn', 'bad'] as const;
const surfaces = ['bg', 'card', 'card2'] as const;

// Judge only rendered tokens. No seed, harmony targets or generator rankings.
// Thresholds are adjustable taste preferences, not accessibility certification.
function inspect(t: ThemeTokens) {
  const findings: { category: string; loss: number; advice: string }[] = [];
  function deduct(category: string, weight: number, severity: number, advice: string) {
    const loss = Math.round(weight * Math.max(0, Math.min(1, severity)));
    explain(category, loss, advice);
  }
  function explain(category: string, loss: number, advice: string) {
    if (loss) findings.push({ category, loss, advice });
  }
  const color = (key: keyof ThemeTokens) => toOklch(t[key]);
  const distance = (a: keyof ThemeTokens, b: keyof ThemeTokens) => deltaE(color(a), color(b));
  const closest = (pairs: [keyof ThemeTokens, keyof ThemeTokens][]) =>
    pairs.map(([a,b]) => ({ a, b, d: distance(a,b) })).sort((x,y) => x.d-y.d)[0];
  const brand = closest([['primary','secondary'], ['primary','accent'], ['secondary','accent']]);
  deduct('Separation', 20, 1 - brand.d / 0.105,
    `Separate ${brand.a} and ${brand.b} by tone or hue (ΔE OK ${brand.d.toFixed(3)}).`);
  const clash = closest(brands.flatMap(a => states.map(b => [a,b] as [typeof a, typeof b])));
  deduct('Status confusion', 15, 1 - clash.d / 0.075,
    `Move ${clash.a} away from ${clash.b} (ΔE OK ${clash.d.toFixed(3)}).`);
  const fit = referenceFit(brands.map(k => t[k]));
  explain('Hue spacing', fit.hue,
    'Try bringing two brand hues closer together or shifting the accent.');
  explain('Chroma balance', fit.balance,
    'Compare the strength of the three brand colors. Adjust one before changing overall saturation.');
  explain('Intensity', fit.intensity,
    'Try a different saturation level. Peak chroma differs from similar palettes.');
  const surface = closest([['bg','card'], ['card','card2']]);
  deduct('Depth', 10, 1 - surface.d / 0.035,
    `Increase the tone step between ${surface.a} and ${surface.b}.`);
  const pairs: [keyof ThemeTokens, keyof ThemeTokens][] = [];
  for (const s of surfaces) pairs.push(['text',s], ['textMuted',s]);
  for (const k of [...brands, ...states]) pairs.push([`${k}Fg`, k]);
  const worst = pairs.map(([fg,bg]) => ({ fg, bg, ratio: contrastRatio(t[fg],t[bg]) }))
    .sort((a,b) => a.ratio-b.ratio)[0];
  deduct('Legibility', 25, worst.ratio < 4.5 ? (5 - worst.ratio) / 3 : 0,
    `Raise ${worst.fg} on ${worst.bg} from ${worst.ratio.toFixed(2)} to 4.5 or higher.`);
  const score = 100 - findings.reduce((sum,f) => sum+f.loss,0);
  return { reference: fit.score, usability: score - fit.score, score,
    findings: findings.sort((a,b) => b.loss-a.loss) };
}

export function reviewPalette(pair: { light: ThemeTokens; dark: ThemeTokens }) {
  const light = inspect(pair.light);
  const dark = inspect(pair.dark);
  return { version: 2, score: Math.round((light.score + dark.score)/2), light, dark };
}
