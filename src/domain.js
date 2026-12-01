import {hydratePeople} from './detection.js';
export function hydrate(raw) {
  return { ...raw, people:raw.people?hydratePeople(raw.people):null,peopleSp:raw.peopleSp?.map(c=>({c:Int32Array.from(c)})),sp: raw.sp.map(c => ({ c: Int32Array.from(c) })), w: Float32Array.from(raw.w), kq: Uint8Array.from(raw.kq), lam: Float32Array.from(raw.lam), masks: raw.masks.map(s => Uint8Array.from(atob(s), c => c.charCodeAt(0))) };
}

// Nearest candidate wins, including rejections. Valid candidates win exact ties.
export function snap(data, x, y) {
  let best = null, distance2 = Infinity;
  data.sites.forEach((p, site) => {
    const d = (x - p[0]) ** 2 + (y - p[1]) ** 2;
    if (d < distance2) { distance2 = d; best = { site, x:p[0], y:p[1], valid:true }; }
  });
  data.rejected.forEach(p => {
    const d = (x - p[0]) ** 2 + (y - p[1]) ** 2;
    if (d < distance2) { distance2 = d; best = { x:p[0], y:p[1], valid:false, why:p[2] }; }
  });
  return best;
}

export function score(data, set, model = globalThis.ARES.model) {
  const result = model.covOfSet(data.sp, data.N, set, data.w, data.kq, data.W);
  let people = 0;
  for (let c = 0; c < data.N; c++) if (result.cnt[c] > 0) people += data.lam[c];
  return { ...result, people };
}

export function plan(data, model = globalThis.ARES.model) {
  const start = performance.now();
  const result = model.greedy(data.sp, data.sites.length, data.N, data.w, data.kq, data.W, .999, 5);
  const ms = performance.now() - start;
  return { ...result, ms };
}

export function mapPoint(S, x, y) { return [(x / S + .5), (.5 - y / S)]; }
export function worldPoint(S, u, v) { return [(u - .5) * S, (.5 - v) * S]; }
export const pct = value => `${Math.round(value * 100)}%`;
