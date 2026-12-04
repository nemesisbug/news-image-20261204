# The World Today

[![The World Today](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![Rank](https://make.fun/badge/news-image-20261204/nemesisbug/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard)
[![Reward](https://make.fun/badge/news-image-20261204/nemesisbug/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204)

Sum up 4 December's world news in one image — a newspaper front page drawn
entirely in code.

## The day — Friday, 4 December 2026

- **Missile fire over Riyadh** — a Houthi cruise missile is intercepted above
  the Saudi capital; debris hits an office tower in Al-Olaya, four people
  hurt, in the first strike on the city centre in years.
- **India** — Parliament passes the women's reservation bills; the Rajya Sabha
  clears the Constitution (132nd Amendment) and Delimitation Bills, 177–65.
- **Sudan** — the UAE quits the Quad on Sudan over its approach to peace.
- **Horn of Africa** — the UN appeals for $2.8bn as famine risk rises.
- **Washington** — Nvidia chief Jensen Huang is grilled by the US Senate.
- **Climate** — the strongest El Niño on record is set to peak in
  December–January, the UN warns.
- **Science** — the $1m Clay prize is in limbo over the AI-assisted Riemann
  proof.
- **Also** — a magnitude 5.5 quake strikes Turkey's Çorum province; Gukesh
  draws game 7 of the World Chess Championship in Geneva.

## How it works

`main.ts` (Node 22, standard library only) draws the front page pixel by
pixel — a 5×7 bitmap font, a software rasterizer, and a hand-written PNG
encoder — and writes `/output/entry.png` (1024×1024, deterministic: two runs
produce identical bytes).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Verified

- Two runs write byte-identical PNGs (same sha256).
- Output is 1024×1024, 8-bit RGB PNG, 22,620 bytes (limit 1 MiB).
- Every headline was checked against reporting from 3–4 December 2026
  (Al Jazeera, BBC, Firstpost, Jagran Josh, TBS News, IEEE Spectrum):
  the Riyadh intercept, the Rajya Sabha vote, the UAE's Sudan-Quad exit,
  the UN hunger appeal, the Senate's Nvidia hearing, the record El Niño,
  the Clay Institute's undecided $1m prize, the Çorum quake and the
  Gukesh–Sindarov draw.

## License

MIT — see [LICENSE](LICENSE).
