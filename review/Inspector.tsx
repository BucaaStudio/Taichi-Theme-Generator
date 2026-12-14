import React, { useState } from 'react';
import type { DualTheme } from '../types';
import { reviewPalette } from './reviewer';

const storageKey = 'taichi.private.ratings.v1';
function ratings() {
  try { return JSON.parse(localStorage.getItem(storageKey) ?? '{}') ?? {}; }
  catch { return {}; }
}

export default function Inspector({ theme }: { theme: DualTheme }) {
  const review = reviewPalette(theme);
  const pair = { light: theme.light, dark: theme.dark };
  const key = JSON.stringify(pair);
  const [saved, setSaved] = useState(ratings);
  const [error, setError] = useState(false);
  function rate(rating: number) {
    const next = { ...saved, [key]: { ...pair, rating, review, seed: theme.seed, mode: theme.mode } };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(next);
      setError(false);
    } catch { setError(true); }
  }
  function download() {
    const link = document.createElement('a');
    link.download = 'palette-ratings.json';
    link.href = URL.createObjectURL(new Blob([JSON.stringify(Object.values(saved), null, 2)], { type: 'application/json' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <aside aria-label="Palette review" style={{position:'fixed', bottom:16, right:16, zIndex:100, width:'min(318px, 92vw)',
      maxHeight:'75vh', overflow:'auto', padding:14, borderRadius:12, background:'#18191d',
      color:'#fafafa', boxShadow:'0 6px 28px #0004', font:'13px/1.5 system-ui'}}>
      <div style={{marginBottom:8}}>Your rating · {saved[key] ? `${saved[key].rating}/5 saved` : '1 poor to 5 excellent'}</div>
      {[1,2,3,4,5].map(n => (
        <button key={n} aria-pressed={saved[key]?.rating === n} onClick={() => rate(n)}
          style={{padding:'6px 14px', marginRight:5, borderRadius:6,
            background:saved[key]?.rating === n ? '#3563ce' : '#343640'}}>{n}</button>
      ))}
      {error && <p>Could not save to browser storage.</p>}
      <details style={{marginTop:10}}>
        <summary style={{cursor:'pointer', fontWeight:600}}>Private review · {review.score}/100</summary>
        {(['light','dark'] as const).map(side => (
          <section key={side} style={{marginTop:12}}>
            <strong>{side === 'light' ? 'Light' : 'Dark'} · {review[side].score}</strong>
            <div>Reference fit {review[side].reference}/30 · UI {review[side].usability}/70</div>
            {review[side].findings.map(f => (
              <p key={f.category} style={{marginTop:5, color:'#e2e3ec'}}>−{f.loss} · {f.advice}</p>
            ))}
          </section>
        ))}
        <button onClick={download} style={{display:'block', marginTop:12, textDecoration:'underline'}}>
          Export ratings ({Object.keys(saved).length})
        </button>
      </details>
    </aside>
  );
}
