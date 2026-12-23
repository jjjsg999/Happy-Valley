# Proof: four phones, one race

Runs the playtested rules inside a Cloudflare Durable Object, with four simulated phones on slow connections.

```
npx wrangler dev --config spike/wrangler.jsonc --port 8787     # one terminal
node spike/four-phones.mjs                                     # another; LAG=150 JITTER=60 for a bad network
```

| One-way delay | Same result on all four | Own horse, 99% within | Rivals, 99% within | Largest single correction |
|---|---|---|---|---|
| 60 to 90 ms | Yes | 0.26 m | 0.45 m | 0.32 m |
| 150 to 210 ms | Yes | 0.65 m | 1.21 m | 0.96 m |

Measured 23 December 2026 with Wrangler 4.177.0, about 9 KB a second per phone. The phones were simulated in Node on one machine; no real phone or real network has been tested.

- `room.js`: the race on the server, and how the field is filled
- `predict.js`: what each phone shows
- `worker.js`: the Cloudflare wrapper
- Missing on purpose: lobby, ready, host, reconnecting, limits on input. The spec covers them.
