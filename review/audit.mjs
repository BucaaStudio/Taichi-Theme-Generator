import { createServer } from 'vite';
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null } });
try {
  const { generateWithControls, randomizeAdjustments } = await server.ssrLoadModule('/utils/themeControls.ts');
  const { seedFromHue } = await server.ssrLoadModule('/utils/paletteEngine.ts');
  const { reviewPalette } = await server.ssrLoadModule('/review/reviewer.ts');
  const { designPresets } = await server.ssrLoadModule('/utils/harmonies.ts');
  const { referenceFit } = await server.ssrLoadModule('/review/referenceFit.ts');
  const groups = Object.values(designPresets).map(p => p.colors);
  const shuffled = [];
  for (const a of groups) for (const b of groups) for (const c of groups) {
    if (a !== b && b !== c && a !== c) shuffled.push([a[0], b[1], c[2]]);
  }
  const meanFit = rows => (rows.reduce((sum,row) => sum + referenceFit(row).score, 0) / rows.length).toFixed(2);
  console.log('Reference fit /30 before UI adaptation', groups.length, 'held out', meanFit(groups),
    shuffled.length, 'shuffled', meanFit(shuffled));
  const styles = ['monochrome','analogous','complementary','split-complementary','triadic','tetradic','compound','triadic-split'];
  const totals = {};
  for (const style of styles) {
    const scores = [];
    for (let hue = 0; hue < 360; hue += 15) {
      const pair = generateWithControls(style, seedFromHue(hue), {});
      const review = reviewPalette(pair);
      scores.push({ seed: pair.seed, score: review.score });
      for (const side of [review.light, review.dark]) {
        for (const { category, loss } of side.findings) totals[category] = (totals[category] || 0) + loss;
      }
    }
    scores.sort((a,b) => a.score-b.score);
    console.log(style, 'mean', (scores.reduce((n,x) => n+x.score,0)/scores.length).toFixed(1), 'lowest', scores[0]);
  }
  console.log('Total points deducted across both modes', totals);

  // Exercise the unseeded search that Enter uses. Keep separate random
  // streams for order, adjustments and seed so algorithm changes stay comparable.
  const { contrastRatio } = await server.ssrLoadModule('/utils/contrast.ts');
  const { toOklch, deltaE } = await server.ssrLoadModule('/utils/oklch.ts');
  const stream = n => () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const order = stream(415417);
  const count = 192;
  const failures = { body: 0, button: 0, similarTones: 0, brandStatusOverlap: 0 };
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const darkFirst = order() > 0.5;
    // Keep the four draws per shuffle of the original full-range baseline.
    order(); order(); order();
    const options = randomizeAdjustments({ splitAdjustments: false, darkFirst }, {}, stream(i * 1438957 + 111));
    const original = Math.random;
    let pair;
    try {
      Math.random = stream(i * 236989 + 342);
      pair = generateWithControls('random', undefined, options);
    } finally {
      Math.random = original;
    }
    sum += reviewPalette(pair).score;
    const flagged = new Set();
    for (const t of [pair.light, pair.dark]) {
      const roles = ['primary', 'secondary', 'accent'];
      const brand = roles.map(k => toOklch(t[k]));
      const tones = brand.map(c => c.L);
      if (Math.max(...tones) - Math.min(...tones) < 0.06) flagged.add('similarTones');
      if (['bg', 'card', 'card2'].some(k => contrastRatio(t.text, t[k]) < 4.5)) flagged.add('body');
      if (roles.some(k => contrastRatio(t[k], t[k+'Fg']) < 4.5)) flagged.add('button');
      const states = ['good', 'warn', 'bad'].map(k => toOklch(t[k]));
      if (brand.some(b => states.some(s => deltaE(b, s) < 0.05))) flagged.add('brandStatusOverlap');
    }
    for (const key of flagged) failures[key]++;
  }
  console.log('Surprise me', count, 'mean', (sum/count).toFixed(1), 'flagged pairs', failures);
} finally {
  await server.close();
}
