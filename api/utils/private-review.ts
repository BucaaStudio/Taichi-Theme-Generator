import type { ThemeTokens } from '../../types.js';

// Server configuration only. Never attach diagnostics to a client response.
export async function privateReview(pair: { light: ThemeTokens; dark: ThemeTokens }) {
  if (process.env.VERCEL || process.env.NODE_ENV === 'production' || process.env.TAICHI_PRIVATE_REVIEW !== '1') return;
  try {
    const { reviewPalette } = await import('../../review/reviewer.js');
    console.info('Palette review', JSON.stringify(reviewPalette(pair)));
  } catch {
    console.warn('Palette review unavailable');
  }
}
