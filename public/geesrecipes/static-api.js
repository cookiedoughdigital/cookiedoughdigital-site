/* Static read-only API shim for the phone preview. No network, no sheet writes. */
(function () {
  const data = window.GEES_FIXTURE || { recipes: [] };
  const recipes = data.recipes || [];
  const byId = Object.fromEntries(recipes.map(r => [r.id, r]));

  function jsonRes(status, body) {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }

  function list(q, type, scope) {
    q = (q || '').trim().toLowerCase();
    type = (type || '').trim();
    scope = scope || 'all';
    const out = [];
    for (const r of recipes) {
      if (type && String(r.type).toLowerCase() !== type.toLowerCase()) continue;
      if (q) {
        const hay = scope === 'name'
          ? r.name.toLowerCase()
          : [r.name, r.caption, r.type].concat(r.ingredients.map(i => i.item)).join(' ').toLowerCase();
        if (!hay.includes(q)) continue;
      }
      out.push(recipeJson(r, null, false));
    }
    out.sort((a, b) => a.name.replace(/^\W+/, '').toLowerCase().localeCompare(b.name.replace(/^\W+/, '').toLowerCase()));
    return out;
  }

  function types() {
    const c = {};
    for (const r of recipes) c[r.type] = (c[r.type] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([type, n]) => ({ type, n }));
  }

  function recipeJson(r, servings, full) {
    const base = r.base_servings || 4;
    servings = parseInt(servings || base, 10) || base;
    const d = { id: r.id, name: r.name, caption: r.caption, type: r.type, status: r.status, photos: (full ? (r.photos || []) : (r.thumbs || r.photos || [])) };
    if (full) {
      const factor = window.GEES_SCALE.F.from(servings).div(base);
      d.description = r.description || '';
      d.steps = String(r.steps || '').split('\n').filter(s => s.trim());
      d.yield_ = r.yield_ || '';
      d.flags = r.flags || '';
      d.base_servings = base;
      d.servings = servings;
      d.ingredients = r.ingredients.map(i => window.GEES_SCALE.scaleIng(i, factor));
      d.ingredients_text = r.ingredients.map(i => i.raw || i.item || '').join('\n');
    }
    return d;
  }

  const _fetch = window.fetch.bind(window);
  window.fetch = function (url, opt) {
    const u = typeof url === 'string' ? url : (url && url.url) || '';
    let path = u, qs = {};
    try {
      const parsed = new URL(u, location.origin);
      path = parsed.pathname;
      parsed.searchParams.forEach((v, k) => { qs[k] = v; });
    } catch (e) {
      const [p, q] = String(u).split('?');
      path = p;
      if (q) q.split('&').forEach(pair => { const [k, v] = pair.split('='); qs[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    }
    const method = ((opt && opt.method) || 'GET').toUpperCase();
    if (path.startsWith('/api/admin')) {
      return Promise.resolve(jsonRes(403, { error: 'Admin tools are turned off in this phone preview.' }));
    }
    if (path === '/api/types') return Promise.resolve(jsonRes(200, types()));
    if (path === '/api/info') return Promise.resolve(jsonRes(200, { adapter: 'static-preview', master_count: recipes.length, app: "Gee's Recipes (private preview)" }));
    if (path === '/api/recipes') return Promise.resolve(jsonRes(200, list(qs.q, qs.type, qs.scope)));
    const m = path.match(/^\/api\/recipes\/(GR-\d+)$/);
    if (m) {
      const r = byId[m[1]];
      if (!r) return Promise.resolve(jsonRes(404, { error: 'not found' }));
      return Promise.resolve(jsonRes(200, recipeJson(r, qs.servings, true)));
    }
    return _fetch(url, opt);
  };
})();
