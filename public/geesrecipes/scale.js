/* JS port of app/engine/scale.py (Jason's D3 scaler). Preview only. */
(function (global) {
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  class F {
    constructor(n, d) {
      if (d === undefined) { d = 1; }
      if (typeof n === 'string') {
        if (n.includes('/')) { const p = n.split('/'); n = +p[0]; d = +p[1]; }
        else { n = +n; }
      }
      n = Number(n); d = Number(d);
      if (!d) throw new Error('zero denom');
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(Math.round(n), Math.round(d));
      this.n = Math.round(n) / g;
      this.d = Math.round(d) / g;
    }
    static from(x) { return x instanceof F ? x : new F(x); }
    get numerator() { return this.n; }
    get denominator() { return this.d; }
    valueOf() { return this.n / this.d; }
    add(o) { o = F.from(o); return new F(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { o = F.from(o); return new F(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { o = F.from(o); return new F(this.n * o.n, this.d * o.d); }
    div(o) { o = F.from(o); return new F(this.n * o.d, this.d * o.n); }
    eq(o) { o = F.from(o); return this.n === o.n && this.d === o.d; }
    lt(o) { return +this < +F.from(o); }
    gt(o) { return +this > +F.from(o); }
    ge(o) { return +this >= +F.from(o); }
    absDiff(o) { const x = this.sub(o); return new F(Math.abs(x.n), x.d); }
    trunc() { return Math.trunc(+this); }
  }
  const UNI = { '¼': new F(1, 4), '½': new F(1, 2), '¾': new F(3, 4), '⅓': new F(1, 3), '⅔': new F(2, 3), '⅛': new F(1, 8) };
  function _snap(v, steps) {
    let best = steps[0];
    let bestKey = [Infinity, Infinity];
    for (const c of steps) {
      const key = [+c.sub(v) === 0 ? 0 : Math.abs(+c - +v), -(+c)];
      if (key[0] < bestKey[0] || (key[0] === bestKey[0] && key[1] < bestKey[1])) {
        best = c; bestKey = key;
      }
    }
    return best;
  }
  function _eighths(maxv) {
    const out = []; const lim = Math.trunc(+maxv * 8) + 9;
    for (let i = 0; i < lim; i++) out.push(new F(i, 8));
    return out;
  }
  function _thirds(maxv) {
    const out = []; const lim = Math.trunc(+maxv * 3) + 4;
    for (let i = 0; i < lim; i++) out.push(new F(i, 3));
    return out;
  }
  function scale(q, unit, factor) {
    if (q == null) return [null, unit, false, false];
    q = F.from(q); factor = F.from(factor);
    let v = q.mul(factor);
    let exact = v;
    if (unit === 'cup') {
      if (v.lt(new F(1, 4))) { unit = 'Tbsp'; v = v.mul(16); exact = v; }
      else {
        const steps = _eighths(v.add(1)).concat(_thirds(v.add(1)));
        const seen = new Map(); const uniq = [];
        for (const s of steps) { const k = s.n + '/' + s.d; if (!seen.has(k)) { seen.set(k, 1); uniq.push(s); } }
        const c = _snap(v, uniq);
        return [c, 'cup', !c.eq(exact), false];
      }
    }
    if (unit === 'Tbsp') {
      if (v.ge(4)) {
        const [q2, u2, ap] = scale(v.div(16), 'cup', 1);
        return [q2, u2, ap || !q2.mul(16).eq(v), false];
      }
      if (v.lt(1)) { unit = 'tsp'; v = v.mul(3); exact = v; }
      else {
        const steps = [];
        for (let i = 2; i < Math.trunc(+v * 2) + 4; i++) steps.push(new F(i, 2));
        const c = _snap(v, steps);
        return [c, 'Tbsp', !c.eq(exact), false];
      }
    }
    if (unit === 'tsp') {
      if (v.ge(3) && v.div(3).mul(2).denominator === 1) {
        return [v.div(3), 'Tbsp', false, false];
      }
      if (v.lt(new F(1, 8))) return [null, 'tsp', true, true];
      const step = v.lt(1) ? new F(1, 8) : new F(1, 4);
      const steps = [];
      for (let i = 1; i < Math.trunc(+v / +step) + 3; i++) steps.push(step.mul(i));
      const c = _snap(v, steps);
      return [c, 'tsp', !c.eq(exact), false];
    }
    if (unit === 'stick') {
      if (v.lt(new F(1, 4))) return scale(v.mul(8), 'Tbsp', 1);
      const steps = [];
      for (let i = 1; i < Math.trunc(+v * 4) + 3; i++) steps.push(new F(i, 4));
      const c = _snap(v, steps);
      return [c, 'stick', !c.eq(exact), false];
    }
    if (unit === 'oz') {
      const step = v.lt(2) ? new F(1, 4) : new F(1, 2);
      const steps = [];
      for (let i = 1; i < Math.trunc(+v / +step) + 3; i++) steps.push(step.mul(i));
      const c = _snap(v, steps);
      return [c, 'oz', !c.eq(exact), false];
    }
    if (unit === 'lb') {
      if (v.lt(new F(1, 4))) return scale(v.mul(16), 'oz', 1);
      const steps = [];
      for (let i = 1; i < Math.trunc(+v * 4) + 3; i++) steps.push(new F(i, 4));
      const c = _snap(v, steps);
      return [c, 'lb', !c.eq(exact), false];
    }
    const steps = [];
    for (let i = 1; i < Math.trunc(+v * 2) + 3; i++) steps.push(new F(i, 2));
    const c = _snap(v, steps);
    return [c, unit, !c.eq(exact), false];
  }
  function mixed(q) {
    q = F.from(q);
    const w = Math.trunc(q.numerator / q.denominator);
    const r = q.sub(w);
    return [w, r.numerator, r.denominator];
  }
  function limitDenom(x, maxd) {
    // Farey neighbor from amount string; Python uses Fraction.limit_denominator(24)
    let best = new F(Math.round(x), 1), bestErr = Math.abs(+best - x);
    for (let d = 1; d <= maxd; d++) {
      const n = Math.round(x * d);
      const f = new F(n, d);
      const err = Math.abs(+f - x);
      if (err < bestErr - 1e-15 || (Math.abs(err - bestErr) < 1e-15 && d < best.d)) {
        best = f; bestErr = err;
      }
    }
    return best;
  }
  const PLURAL = new Set(['cup','stick','package','bag','can','box','clove','slice','head','sprig','stalk','jar','bottle','envelope','packet','ear','square','rack','drop','pinch','dash','handful','pt','bunch']);
  function unitLabel(unit, q) {
    if (!unit || unit === 'ea') return '';
    if (q != null && +q > 1 && PLURAL.has(unit)) return unit === 'bunch' ? unit + 'es' : unit + 's';
    return unit;
  }
  function scaleIng(i, factor) {
    const out = { item: i.item, note: i.note, flag: i.flags || i.flag || '', has_amount: false, changed: false, raw: i.raw || '' };
    if (i.amount == null || i.amount === '') return out;
    const q0 = limitDenom(Number(i.amount), 24);
    const [q, unit, approx, pinch] = scale(q0, i.unit, factor);
    if (pinch) { out.has_amount = true; out.pinch = true; out.changed = +F.from(factor) !== 1; return out; }
    if (q == null) return out;
    const [w, n, d] = mixed(q);
    out.has_amount = true; out.whole = w; out.num = n; out.den = d; out.approx = !!approx;
    out.unit = unitLabel(unit, q);
    out.changed = (!q.eq(q0) || unit !== i.unit) || +F.from(factor) !== 1;
    return out;
  }
  global.GEES_SCALE = { F, scale, mixed, scaleIng, unitLabel };
})(window);
