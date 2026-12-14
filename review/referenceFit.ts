import { hueDifference, toOklch } from '../utils/oklch.js';

// Three chromatic roles per reference, excluding paper and ink. Keep the
// six selectable presets out of this sample to avoid rewarding exact copies.
const references = [
  // https://color.adobe.com/explore
  'd99f59 a67153 733f2d', 'a27a86 77686d cb7790', 'dcc573 ea7671 5c8f57',
  // https://coolors.co/palettes/trending
  '6f1d1b bb9457 99582a', 'cdb4db ffafcc a2d2ff', 'ccd5ae faedcd d4a373',
  '023e8a 0077b6 48cae4', 'ffa5ab da627d a53860', '386641 a7c957 bc4749',
  '4a4e69 9a8c98 c9ada7', '219ebc 023047 fb8500', 'a4133c ff4d6d ff8fa3',
  'e6ccb2 b08968 7f5539', '390099 ff0054 ffbd00', '01497c 2a6f97 89c2d9',
  '9d0208 e85d04 ffba08', 'edafb8 dedbd2 b0c4b1',
].map(row => row.split(' ').map(hex => '#' + hex));

// Compare relationships, not literal colors. Sorting makes this invariant
// to swatch order. UI roles and contrast are evaluated separately.
function profile(swatches: readonly string[]) {
  const colors = swatches.map(toOklch);
  const [low, mid, high] = colors.map(c => c.C).sort((a,b) => a-b);
  const peak = Math.max(0.01, high);
  const hues = colors.flatMap((a,i) => colors.slice(i+1).map(b =>
    hueDifference(a.H,b.H) / 180 * Math.min(1, a.C/0.035, b.C/0.035)
  )).sort((a,b) => a-b);
  return { hues, balance: [low/peak, mid/peak], intensity: [high/0.25] };
}

const samples = references.map(profile);
function difference(a: number[], b: number[]) {
  return a.reduce((sum,x,i) => sum + Math.abs(x-b[i]),0)/a.length;
}

export function referenceFit(swatches: readonly string[]) {
  if (swatches.length !== 3) throw new Error('Expected three brand swatches');
  const p = profile(swatches);
  const nearest = samples.map(s => {
    const hue = difference(p.hues,s.hues);
    const balance = difference(p.balance,s.balance);
    const intensity = difference(p.intensity,s.intensity);
    return { hue, balance, intensity, distance: 0.5*hue + 0.3*balance + 0.2*intensity };
  }).sort((a,b) => a.distance-b.distance).slice(0,3);
  const mean = (key: keyof typeof nearest[number]) =>
    nearest.reduce((sum,n) => sum+n[key],0)/nearest.length;
  const loss = (weight: number, distance: number) => Math.round(weight * Math.min(1, distance / 0.45));
  const hue = loss(15, mean('hue'));
  const balance = loss(9, mean('balance'));
  const intensity = loss(6, mean('intensity'));
  return { hue, balance, intensity, score: 30 - hue - balance - intensity };
}
