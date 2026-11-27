// STOCH-EPIC mathematical engine
// Euler-Maruyama diffusion approximation for stochastic transmission.
// Reproducible pseudo-random numbers are used when a seed is supplied.

function makeRng(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return function() {
    state = (1664525 * state + 1013904223) >>> 0;
    return (state + 0.5) / 4294967296;
  };
}

function makeNormal(rng) {
  let spare = null;
  return function() {
    if (spare !== null) { const x = spare; spare = null; return x; }
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    const mag = Math.sqrt(-2 * Math.log(u));
    const z0 = mag * Math.cos(2 * Math.PI * v);
    spare = mag * Math.sin(2 * Math.PI * v);
    return z0;
  };
}

function simulateDengue(p, seedOffset = 0) {
  const rng = makeRng(p.seed + seedOffset);
  const normal = makeNormal(rng);
  const dt = p.dt, steps = Math.ceil(p.days / dt);
  const Nh0 = p.Nh, Nv0 = p.Nv;
  let Sh = Nh0 - p.Ih0, Eh = 0, Ih = p.Ih0, Rh = 0;
  let Sv = Nv0 - p.Iv0, Ev = 0, Iv = p.Iv0;
  const data = [];
  const recordEvery = Math.max(1, Math.round(1 / dt));

  for (let n = 0; n <= steps; n++) {
    const t = n * dt;
    if (n % recordEvery === 0 || n === steps) {
      data.push({day: Number(t.toFixed(2)), Sh, Eh, Ih, Rh, Sv, Ev, Iv});
    }
    if (n === steps) break;

    const Nh = Math.max(1, Sh + Eh + Ih + Rh);
    const Nv = Math.max(1, Sv + Ev + Iv);
    const lambdaH = p.a * p.bhv * Iv / Nh;
    const lambdaV = p.a * p.bvh * Ih / Nh;
    const forceH = Math.max(0, lambdaH * Sh);
    const forceV = Math.max(0, lambdaV * Sv);

    // Seasonal recruitment, with phase chosen so recruitment is high near day 90.
    const seasonal = 1 + p.eta * Math.cos(2 * Math.PI * (t - 90) / 365);
    const birthH = p.muh * Nh0;
    const birthV = p.muv * Nv0 * seasonal;

    // Brownian transmission increments: paired +/- terms preserve transfer.
    const dWH = Math.sqrt(dt) * normal();
    const dWV = Math.sqrt(dt) * normal();
    const noiseH = p.sigma * Math.sqrt(forceH) * dWH;
    const noiseV = p.sigma * Math.sqrt(forceV) * dWV;

    // Drift and stochastic updates.
    let dSh = (birthH - forceH - p.muh * Sh) * dt - noiseH;
    let dEh = (forceH - (p.kh + p.muh) * Eh) * dt + noiseH;
    let dSv = (birthV - forceV - p.muv * Sv) * dt - noiseV;
    let dEv = (forceV - (p.kv + p.muv) * Ev) * dt + noiseV;

    // Progression/recovery transfers are deterministic in this first version.
    const progressH = Math.min(Eh, p.kh * Eh * dt);
    const recoverH = Math.min(Ih, p.gamma * Ih * dt);
    const progressV = Math.min(Ev, p.kv * Ev * dt);

    // Apply non-negative safeguards to each compartment.
    Sh = Math.max(0, Sh + dSh);
    Eh = Math.max(0, Eh + dEh - progressH);
    Ih = Math.max(0, Ih + progressH - recoverH - p.muh * Ih * dt);
    Rh = Math.max(0, Rh + recoverH - p.muh * Rh * dt);

    Sv = Math.max(0, Sv + dSv);
    Ev = Math.max(0, Ev + dEv - progressV);
    Iv = Math.max(0, Iv + progressV - p.muv * Iv * dt);

    // Guard against numerical explosion from an unusually large Gaussian increment.
    const capH = 5 * Nh0, capV = 10 * Nv0;
    Sh = Math.min(Sh, capH); Eh = Math.min(Eh, capH);
    Ih = Math.min(Ih, capH); Rh = Math.min(Rh, capH);
    Sv = Math.min(Sv, capV); Ev = Math.min(Ev, capV); Iv = Math.min(Iv, capV);
  }
  return data;
}

function quantile(values, q) {
  const sorted = values.slice().sort((a,b)=>a-b);
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function monteCarlo(p, count = 100) {
  const paths = [];
  for (let i = 0; i < count; i++) paths.push(simulateDengue(p, i * 7919));
  const length = paths[0].length;
  const summary = [];
  for (let j = 0; j < length; j++) {
    const values = paths.map(path => path[j].Ih);
    summary.push({
      day: paths[0][j].day,
      low: quantile(values, 0.10),
      median: quantile(values, 0.50),
      high: quantile(values, 0.90)
    });
  }
  return {paths, summary};
}