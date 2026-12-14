Add `?debug=true` to a local Vite development URL for the score and 1–5 rating controls. Alternatively run `npm run review` and open http://127.0.0.1:5185/?debug=true. Expand Private review to inspect each finished pair. Ratings are stored in that browser profile on that origin. Export downloads a JSON snapshot of rated colors, scores and preferences. No ratings are sent to a server.

Run `npm run audit:palettes` before and after tuning. It checks the same 24 hues per harmony at default controls. This measures coverage across hues, not the frequency of results in random generation. Compare personal ratings with deductions before optimizing the generator. A monochrome palette can intentionally have low separation.

For local MCP and REST generation, set `TAICHI_PRIVATE_REVIEW=1` on the local server process to log scores and deductions. Leave it unset on shared machines. Production and Vercel logging are disabled.

## Reviewer v2

The 30 reference points compare three brand swatches with 17 hand-selected triples from [Adobe Explore](https://color.adobe.com/explore) and [Coolors Trending](https://coolors.co/palettes/trending). The three nearest profiles inform hue spacing (15), relative chroma (9) and peak chroma (6). The remaining 70 points cover role separation (20), status confusion (15), surface depth (10) and text contrast (25). These weights are design judgments. A high score does not predict individual preference.

The audit compares six held-out source triples against all 120 cross-preset mixes before adapting them to UI roles. This is a small sanity check. Ratings exported before v2 use a different rubric.

The final audit simulates 192 unlocked Random shuffles with shared adjustments and both generation orders. It counts a pair once per issue if either side has body or brand button contrast below 4.5, a brand lightness range below 0.06 in OKLCH, or a brand and status color separated by less than 0.05 in OKLab. The latter two are diagnostic thresholds for visual inspection.
