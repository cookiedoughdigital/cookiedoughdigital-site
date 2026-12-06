// Gee's Recipes - private test front end (phone-first, max-width 430px).
const $app = document.getElementById('app');
const qp = new URLSearchParams(location.search);
if (qp.get('role')) localStorage.setItem('gr_role', qp.get('role'));
let role = localStorage.getItem('gr_role') || 'viewer';
if (window.GEES_PREVIEW) role = 'viewer';
const isAdmin = () => role === 'admin';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const displayName = s => String(s ?? '').replace(/Cook TImes/g, 'Cook Times');
const SHARE_URL = 'https://www.cookiedoughdigital.com/geesrecipes/';
let deferredInstall = null;
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; refreshInstallHint(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; refreshInstallHint(); });
function refreshInstallHint() {
  const el = document.getElementById('install-hint');
  if (!el) return;
  if (isStandalone()) { el.hidden = true; el.innerHTML = ''; return; }
  if (deferredInstall) {
    el.hidden = false;
    el.innerHTML = '<button type="button" class="btn sec" id="install-btn">Add to Home Screen</button>';
    const b = document.getElementById('install-btn');
    if (b) b.onclick = async () => {
      try { deferredInstall.prompt(); await deferredInstall.userChoice; } catch (e) {}
      deferredInstall = null; refreshInstallHint();
    };
    return;
  }
  if (isIOS()) {
    el.hidden = false;
    el.innerHTML = '<p class="install-ios">On iPhone: tap Share, then Add to Home Screen.</p>';
    return;
  }
  el.hidden = true; el.innerHTML = '';
}
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = new URL('sw.js', document.baseURI).href;
    const scope = new URL('./', document.baseURI).href;
    const path = new URL(swUrl).pathname;
    if (!(path.endsWith('/sw.js') || path === '/sw.js')) return;
    navigator.serviceWorker.register(swUrl, { scope }).catch(() => {});
  });
}

const PASTEL = {All:'#C4E2DA',Appetizers:'#F7CDA6',Breads:'#F5E39B',Bread:'#F5E39B','Breadings & Batters':'#F5E39B',Casseroles:'#C3E0B8',Desserts:'#BBD6EC',Marinades:'#EDC2D8',Proteins:'#D8CAEE',Sauces:'#F4BBB2',Soups:'#C4E2DA',Vegetables:'#C3E0B8',Starches:'#F5E39B',Seasonings:'#EDC2D8',Seasoning:'#EDC2D8',Salad:'#C3E0B8'};
const TILE = ['#F7CDA6','#C3E0B8','#BBD6EC','#F4BBB2','#D8CAEE','#F5E39B'];
function pastel(type){ if (PASTEL[type]) return PASTEL[type]; let n=0; for (const c of type||'') n=(n*31+c.charCodeAt(0))>>>0; return TILE[n%TILE.length]; }
function typeChip(type, sel){
  const is = !!sel;
  const bg = is ? '' : `background:${pastel(type)};border-color:rgba(30,42,68,.12)`;
  return `<button type="button" class="chip ${is?'sel':'pastel'}" style="${bg}" data-type="${esc(type)}" aria-pressed="${is?'true':'false'}">${esc(type)}</button>`;
}

const api = async (path, opt = {}) => {
  const r = await fetch(path, { ...opt, headers: { 'X-Role': role, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j;
};
const state = { q: '', type: '', scope: 'all', recipes: null, types: null, add: null, edit: null, done: {}, error: null };
const ic = {
  search: '<svg width="22" height="22" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  home: '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/></svg>',
  plus: '<svg width="30" height="30" viewBox="0 0 24 24" style="stroke-width:2.8"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  chev: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  edit: '<svg width="16" height="16" viewBox="0 0 24 24" style="stroke-width:2.6"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>',
  user: '<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/></svg>',
  flag: '<svg width="12" height="12" viewBox="0 0 24 24" style="stroke-width:2.4;stroke:currentColor;fill:currentColor"><path d="M5 3v18"/><path d="M5 4h11l-2 4 2 4H5"/></svg>',
  qr: '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="5.2" y="5.2" width="2.6" height="2.6"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="16.2" y="5.2" width="2.6" height="2.6"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="5.2" y="16.2" width="2.6" height="2.6"/><path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM17.5 17.5h3v3h-3z"/></svg>',
  close: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
function img(el, urls) {
  let i = 0; const next = () => { if (i >= urls.length) return; const t = new Image(); const u = urls[i++];
    t.onload = () => { el.style.backgroundImage = `url("${u}")`; el.classList.add('has'); el.classList.remove('nop'); };
    t.onerror = next; t.src = u; };
  next();
}
function bindImgFallback(el) {
  el.addEventListener('error', function onerr() {
    let rest = [];
    try { rest = JSON.parse(el.getAttribute('data-fallbacks') || '[]'); } catch (e) { rest = []; }
    if (!rest.length) { el.removeEventListener('error', onerr); el.removeAttribute('src'); el.classList.add('nop'); return; }
    el.setAttribute('data-fallbacks', JSON.stringify(rest.slice(1)));
    el.src = rest[0];
  });
}
function photoImg(urls, opts) {
  opts = opts || {};
  const alt = opts.alt || '';
  const w = opts.w || 56, h = opts.h || 56;
  const cls = opts.cls || 'thumb';
  if (!urls || !urls.length) {
    return `<div class="${cls} nop" role="img" aria-label="${esc(alt || 'No dish photo yet')}"></div>`;
  }
  const loading = opts.eager ? 'eager' : 'lazy';
  const prio = opts.high ? ' fetchpriority="high"' : '';
  const rest = esc(JSON.stringify(urls.slice(1)));
  return `<img class="${cls}" src="${esc(urls[0])}" alt="${esc(alt)}" width="${w}" height="${h}" loading="${loading}" decoding="async"${prio} data-fallbacks='${rest}'>`;
}
const wordmark = () => `<div class="wm" style="font-size:30px"><b>Gee's</b> <span>Recipes</span></div>`;
function roleChip() {
  if (window.GEES_PREVIEW) return '';
  return `<button class="chip-role role-btn ${role}" id="rolebtn" title="Test only: switch role">${ic.user}${isAdmin() ? 'Admin · Gary' : 'Viewer · read-only'}</button>`;
}
function nav(active) {
  const add = isAdmin() ? `<button type="button" class="add" data-go="#/add"><div class="fab">${ic.plus}</div>Add recipe</button>` : '';
  return `<div class="nav" role="navigation" aria-label="Main"><button type="button" class="it ${active === 'home' ? 'on' : ''}" data-go="#/">${ic.home}<span>Recipes</span></button>
   ${add}
   <button type="button" class="it" id="focus-search">${ic.search}<span>Search</span></button>
   <button type="button" class="it" id="open-share" aria-haspopup="dialog" aria-controls="share-modal" aria-expanded="false">${ic.qr}<span>Share</span></button></div><div class="homebar"></div>`;
}
function bindCommon() {
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => (location.hash = b.dataset.go));
  const rb = document.getElementById('rolebtn');
  if (rb && !window.GEES_PREVIEW) rb.onclick = () => { role = isAdmin() ? 'viewer' : 'admin'; localStorage.setItem('gr_role', role); route(); };
  const fs = document.getElementById('focus-search');
  if (fs) fs.onclick = () => { location.hash = '#/'; setTimeout(() => document.getElementById('q')?.focus(), 50); };
  const sh = document.getElementById('open-share');
  if (sh) sh.onclick = ev => { ev.preventDefault(); openShare(sh); };
}
let shareLastFocus = null;
function shareFocusables() {
  const panel = document.getElementById('share-panel');
  if (!panel) return [];
  return [...panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(el => !el.disabled && el.getAttribute('aria-hidden') !== 'true');
}
function onShareKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeShare(); return; }
  if (e.key !== 'Tab') return;
  const f = shareFocusables();
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function ensureShareModal() {
  let modal = document.getElementById('share-modal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'share-modal';
  modal.className = 'share-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'share-title');
  modal.innerHTML = `<div class="share-backdrop" data-share-close="1"></div>
    <div class="share-panel" id="share-panel" role="document" tabindex="-1">
      <button type="button" class="share-close" id="share-close" aria-label="Close">${ic.close}</button>
      <p id="share-title" class="share-title">Scan to open Gee’s Recipes</p>
      <img class="share-qr" src="Gees_recipes_QR.png" width="260" height="259" alt="QR code that opens Gee’s Recipes at cookiedoughdigital.com/geesrecipes/">
      <button type="button" class="btn sec" id="share-copy">Copy link</button>
      <div id="install-hint" class="install-hint" hidden></div>
    </div>`;
  document.body.appendChild(modal);
  modal.querySelector('[data-share-close]').addEventListener('click', closeShare);
  document.getElementById('share-close').addEventListener('click', closeShare);
  document.getElementById('share-copy').addEventListener('click', copyShareLink);
  refreshInstallHint();
  return modal;
}
function openShare(btn) {
  const modal = ensureShareModal();
  shareLastFocus = btn || document.getElementById('open-share') || document.activeElement;
  modal.hidden = false;
  if (shareLastFocus && shareLastFocus.setAttribute) shareLastFocus.setAttribute('aria-expanded', 'true');
  document.addEventListener('keydown', onShareKey);
  const panel = document.getElementById('share-panel');
  refreshInstallHint();
  (document.getElementById('share-close') || panel).focus();
}
function closeShare() {
  const modal = document.getElementById('share-modal');
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.removeEventListener('keydown', onShareKey);
  const btn = document.getElementById('open-share');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  const copy = document.getElementById('share-copy');
  if (copy) copy.textContent = 'Copy link';
  (shareLastFocus || btn)?.focus();
}
async function copyShareLink() {
  const btn = document.getElementById('share-copy');
  const ok = () => { if (btn) btn.textContent = 'Link copied'; };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(SHARE_URL);
      ok();
      return;
    }
  } catch (e) { /* fall through */ }
  const ta = document.createElement('textarea');
  ta.value = SHARE_URL;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try {
    if (document.execCommand('copy')) ok();
    else window.prompt('Copy this link', SHARE_URL);
  } catch (e) {
    window.prompt('Copy this link', SHARE_URL);
  }
  ta.remove();
}
function reviewBadge(status, where) {
  if (status !== 'Needs review') return '';
  return isAdmin()
    ? `<span class="flag-badge" title="Needs review">${ic.flag} Needs review</span>`
    : `<span class="flag-badge subtle" title="Needs review">${ic.flag}</span>`;
}

// Shared photo picker: Upload (primary) + Generate image (secondary, admin only). Preview has Use / Try again.
function photoPickerHTML(id) {
  if (!isAdmin()) return '';
  return `<div class="lbl">Dish photo</div>
    <div class="bar photobar"><label class="btn pri photo-btn">Upload photo<input id="${id}_upload" type="file" accept="image/*" style="display:none"></label>
      <button class="btn sec photo-btn" id="${id}_gen" type="button">Generate image</button></div>
    <div id="${id}_preview" class="gen-preview" hidden></div>`;
}
function renderPreview(id, holder) {
  const box = document.getElementById(id + '_preview');
  if (!box) return;
  const g = holder.generated, used = holder.staged;
  if (!g && !used) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.classList.toggle('upload', (used && used.kind==='upload') || (!used && false));
  box.classList.toggle('generate', !!(used && used.kind==='generated') || !!(holder.generated && !(used && used.kind==='upload')));
  if (used && used.kind === 'upload') {
    box.classList.add('upload'); box.classList.remove('generate');
    box.innerHTML = `<div class="aiph has upload" style="background-image:url('${esc(used.url)}')" role="img" aria-label="Chosen dish photo preview"></div>
      <p class="prev-note">Photo chosen. Upload is a stub — it is not stored until you approve the recipe, and is not uploaded in this test build.</p>`;
    return;
  }
  if (used && used.kind === 'generated') {
    box.innerHTML = `<div class="aiph has" style="background-image:url('${esc(used.url)}')" role="img" aria-label="Neutral placeholder, no AI image"></div>
      <p class="prev-note">Using this placeholder. Nothing is saved until you approve the recipe.</p>
      <button class="btn ghost" id="${id}_again" type="button">Try again</button>`;
  } else if (g) {
    box.innerHTML = `<div class="aiph has" style="background-image:url('${esc(g.url)}')" role="img" aria-label="Neutral placeholder, no AI image"></div>
      <p class="prev-note mock">${esc(g.note || 'MOCK: no AI image generated.')}</p>
      <div class="bar photobar"><button class="btn pri photo-btn" id="${id}_use" type="button">Use</button>
        <button class="btn sec photo-btn" id="${id}_again" type="button">Try again</button></div>`;
  }
  const use = document.getElementById(id + '_use');
  if (use) use.onclick = () => { holder.staged = { kind: 'generated', url: holder.generated.url, token: holder.generated.token }; renderPreview(id, holder); };
  const again = document.getElementById(id + '_again');
  if (again) again.onclick = () => generatePhoto(id, holder);
}
async function generatePhoto(id, holder) {
  const j = await api('/api/admin/generate-image', { method: 'POST', body: '{}' });
  holder.generated = j; holder.staged = null;
  renderPreview(id, holder);
  const box = document.getElementById(id + '_preview');
  if (box) box.scrollIntoView({block:'nearest', behavior:'instant'});
}
function bindPhotoPicker(id, holder) {
  const up = document.getElementById(id + '_upload');
  const gen = document.getElementById(id + '_gen');
  if (up) up.onchange = () => {
    const f = up.files && up.files[0];
    holder.generated = null;
    holder.staged = f ? { kind: 'upload', url: URL.createObjectURL(f), name: f.name } : null;
    renderPreview(id, holder);
  };
  if (gen) gen.onclick = () => generatePhoto(id, holder);
  renderPreview(id, holder);
}

// ---------------- browse ----------------
async function browse() {
  if (!state.recipes && !state.error) {
    $app.innerHTML = `<div class="screen"><div class="topbar">${wordmark()}${roleChip()}</div><div class="loading">Loading recipes…</div></div>` + nav('home');
    bindCommon();
  }
  try {
    if (!state.types) state.types = await api('/api/types');
    state.recipes = await api(`/api/recipes?q=${encodeURIComponent(state.q)}&type=${encodeURIComponent(state.type)}&scope=${encodeURIComponent(state.scope||'all')}`);
    state.error = null;
  } catch (e) {
    state.error = e.message || 'Could not load recipes';
    $app.innerHTML = `<div class="screen"><div class="topbar">${wordmark()}${roleChip()}</div><div class="error">${esc(state.error)}<br><button class="btn pri" id="retry" type="button">Try again</button></div></div>` + nav('home');
    bindCommon();
    document.getElementById('retry').onclick = () => { state.error=null; browse(); };
    return;
  }
  const top = state.types.slice(0, 10);
  let html = `<div class="screen"><div class="topbar">${wordmark()}${roleChip()}</div>
   <div class="search ${state.q ? 'active' : ''}">${ic.search}<label class="sr-only" for="q">Search recipes or ingredients</label><input id="q" type="search" placeholder="Search recipes or ingredients" value="${esc(state.q)}" autocomplete="off" enterkeyhint="search"></div>
   ${isAdmin() && !window.GEES_PREVIEW ? `<div style="padding:0 20px 4px"><button type="button" class="reload" id="reload-fixture">Refresh from sheet</button></div>` : ''}
   ${state.q ? `<div class="scope"><button type="button" class="chip ${state.scope!=='name'?'sel':''}" data-scope="all" aria-pressed="${state.scope!=='name'}">Names + ingredients</button><button type="button" class="chip ${state.scope==='name'?'sel':''}" data-scope="name" aria-pressed="${state.scope==='name'}">Names only</button></div>` : ''}
   <div class="chips" role="group" aria-label="Recipe type">${typeChip('All', !state.type)}${top.map(t => typeChip(t.type, state.type===t.type)).join('')}</div>
   <div class="sechead"><h2>${esc(state.type || 'All recipes')}</h2><small>${state.recipes.length} recipes</small></div>`;
  let last = '';
  let seen = 0;
  for (const r of state.recipes) {
    const L = (displayName(r.name).replace(/^\W+/, '')[0] || '#').toUpperCase();
    if (L !== last) { html += `<div class="letter">${L}</div>`; last = L; }
    const eager = seen < 6;
    const alt = (r.photos && r.photos.length) ? ('Photo of ' + displayName(r.name)) : 'No dish photo yet';
    html += `<a class="row" href="#/r/${esc(r.id)}">${photoImg(r.photos || [], {eager, high: seen === 0, alt, w:56, h:56})}
      <div class="t"><b>${esc(displayName(r.name))} ${reviewBadge(r.status, 'list')}</b><small>${esc(r.caption || r.type)}</small></div>${ic.chev}</a>`;
    seen++;
  }
  if (!state.recipes.length) html += `<div class="empty">No recipes match${state.q ? ' “'+esc(state.q)+'”' : ''}.</div>`;
  $app.innerHTML = html + `</div>` + nav('home');
  bindCommon();
  $app.querySelectorAll('img[data-fallbacks]').forEach(bindImgFallback);
  $app.querySelectorAll('[data-type]').forEach(c => c.onclick = () => { state.type = (c.dataset.type && c.dataset.type !== 'All') ? c.dataset.type : ''; browse(); });
  $app.querySelectorAll('[data-scope]').forEach(c => c.onclick = () => { state.scope = c.dataset.scope; browse(); });
  const q = document.getElementById('q'); let tm;
  q.oninput = () => { clearTimeout(tm); tm = setTimeout(async () => { state.q = q.value; const pos = q.selectionStart; await browse(); const n = document.getElementById('q'); n.focus(); n.setSelectionRange(pos, pos); }, 250); };
  const rl = document.getElementById('reload-fixture');
  if (rl) rl.onclick = async ev => {
    ev.preventDefault(); ev.stopPropagation();
    rl.disabled = true; rl.textContent = 'Refreshing…';
    try {
      await api('/api/admin/refresh', { method: 'POST', body: '{}' });
      state.recipes = null; state.types = null;
      await browse();
    } catch (e) { alert(e.message); rl.disabled = false; rl.textContent = 'Refresh from sheet'; }
  };
}

// ---------------- recipe ----------------
function amt(i) {
  if (i.pinch) return `<em>a pinch</em>`;
  if (!i.has_amount) return '';
  const fr = i.num ? `<span class="fr"><i>${i.num}</i><b>${i.den}</b></span>` : '';
  const body = `${i.approx ? '≈&nbsp;' : ''}${i.whole || (!i.num ? '0' : '')}${fr}${i.unit ? '&nbsp;' + esc(i.unit) : ''}`;
  return i.changed ? `<em>${body}</em>` : body;
}
async function recipe(id, servings) {
  const r = await api(`/api/recipes/${id}` + (servings ? `?servings=${servings}` : ''));
  const done = state.done[id] || (state.done[id] = new Set());
  const base = r.base_servings, n = r.servings;
  const hasPhoto = !!(r.photos && r.photos.length);
  const heroPhoto = hasPhoto
    ? photoImg(r.photos, {eager:true, high:true, alt:'Dish photo of '+displayName(r.name), w:1000, h:1000, cls:'hero-photo'})
    : '<div class="plate"></div>';
  $app.innerHTML = `<div class="screen nonav"><div class="hero ${hasPhoto ? 'has' : 'nop'}" id="hero">${heroPhoto}
     <div class="top"><button class="round" data-go="#/" aria-label="Back to recipes">${ic.back}</button>${isAdmin() ? `<button class="pill" style="border:0" data-go="#/e/${r.id}">${ic.edit}&nbsp;Edit</button>` : '<span class="chip-role viewer" style="height:30px;font-size:13px">Read-only</span>'}</div>
     ${isAdmin() ? `<button class="pill change" data-go="#/e/${r.id}">Change photo</button>` : ''}</div>
   <div class="rtitle"><h1>${esc(displayName(r.name))} ${reviewBadge(r.status, 'detail')}</h1></div>
   <div class="type-row"><span class="chip pastel" style="background:${pastel(r.type)};border-color:rgba(30,42,68,.12)">${esc(r.type)}</span>${r.caption ? `<span style="font-size:14px;font-weight:700;color:var(--cocoa)">${esc(r.caption)}</span>` : ''}${r.yield_ ? `<span style="font-size:14px;font-weight:700;color:var(--cocoa)">Yield: ${esc(r.yield_)}</span>` : ''}</div>
   ${r.flags ? `<div class="notice ${isAdmin() ? 'admin-flag' : 'viewer-flag'}"><b>Needs review.</b> ${isAdmin() ? esc(r.flags).slice(0, 360) : 'This recipe still has open notes for Gary to look at. You can still use it.'}</div>` : ''}
   <div class="card servings"><div><div class="lbl">Servings</div><button class="reset" id="reset">Reset to ${base}</button></div>
     <div class="stepper"><button class="sb" id="dec" aria-label="Decrease servings">−</button><div class="n" id="n">${n}</div><button class="sb fill" id="inc" aria-label="Increase servings">+</button></div></div>
   <div class="h2">Ingredients</div>
   ${r.ingredients.map((i, k) => `<div class="ing ${done.has(k) ? 'done' : ''}" data-k="${k}"><div class="cb"></div><div class="am ${i.changed ? 'chg' : ''}">${amt(i)}</div>
      <div class="nm">${esc(i.item)}${i.note ? `<small>${esc(i.note)}</small>` : ''}${isAdmin() && i.flag ? `<span class="fl" title="${esc(i.flag)}">⚑</span>` : ''}</div></div>`).join('') || '<div class="empty">No ingredients in the sheet yet.</div>'}
   <div class="h2">Method</div>
   ${r.steps.map((s, k) => `<div class="step"><b>${k + 1}</b><span>${esc(s)}</span></div>`).join('') || '<div class="empty">No method in the sheet yet.</div>'}
   ${r.description ? `<div class="h2">About</div><div class="step"><span>${esc(r.description)}</span></div>` : ''}
   <div style="height:60px"></div></div><div class="homebar"></div>`;
  bindCommon();
  $app.querySelectorAll('img[data-fallbacks]').forEach(bindImgFallback);
  const go = s => recipe(id, Math.max(1, Math.min(48, s)));
  document.getElementById('dec').onclick = () => go(n - 1);
  document.getElementById('inc').onclick = () => go(n + 1);
  document.getElementById('reset').onclick = () => go(base);
  $app.querySelectorAll('.ing').forEach(el => el.onclick = () => { const k = +el.dataset.k; done.has(k) ? done.delete(k) : done.add(k); el.classList.toggle('done'); });
}

// ---------------- admin: edit existing recipe ----------------
async function editFlow(id) {
  if (!isAdmin()) { location.hash = '#/r/' + id; return; }
  if (!state.edit || state.edit.id !== id) {
    const r = await api('/api/recipes/' + id);
    state.edit = { id, name: r.name, type: r.type, caption: r.caption, description: r.description, yield_: r.yield_,
      base: r.base_servings, ingredients: r.ingredients_text, steps: r.steps.join('\n'), flags: r.flags, status: r.status,
      generated: null, staged: r.local_photo ? { kind: 'generated', url: r.local_photo } : null };
  }
  const a = state.edit;
  $app.innerHTML = `<div class="screen withbar"><div class="hdr"><button class="ibtn" data-go="#/r/${a.id}">${ic.back}</button><h1>Edit recipe</h1></div>
    ${a.flags ? `<div class="notice admin-flag"><b>Needs review.</b> Saving will clear these flags and mark the recipe Approved.<br>${esc(a.flags).slice(0, 400)}</div>` : ''}
    <div class="form">
     <label class="lbl" for="f_name">Name</label><input class="field" id="f_name" value="${esc(a.name)}">
     <label class="lbl" for="f_type">Type</label><input class="field" id="f_type" value="${esc(a.type)}">
     <label class="lbl" for="f_caption">Caption</label><input class="field" id="f_caption" value="${esc(a.caption)}">
     <label class="lbl" for="f_desc">Description</label><textarea class="field" id="f_desc">${esc(a.description)}</textarea>
     <label class="lbl" for="f_yield">Yield</label><input class="field" id="f_yield" value="${esc(a.yield_)}">
     <label class="lbl" for="f_base">Base servings</label><input class="field" id="f_base" type="number" min="1" value="${esc(a.base)}" required>
     <p class="help">The servings scaler starts from this number. It is 4 for now unless you change it.</p>
     <label class="lbl" for="f_ing">Ingredients (one per line)</label><textarea class="field" id="f_ing">${esc(a.ingredients)}</textarea>
     <label class="lbl" for="f_steps">Method (one step per line)</label><textarea class="field" id="f_steps">${esc(a.steps)}</textarea>
     ${photoPickerHTML('ed')}
    </div></div>
    <div class="bar savebar"><button class="btn sec" data-go="#/r/${a.id}" style="flex:0 0 110px">Cancel</button>
      <button class="btn ok" id="save">Save &amp; approve</button></div><div class="homebar"></div>`;
  bindCommon();
  const keep = () => Object.assign(a, { name: val('f_name'), type: val('f_type'), caption: val('f_caption'), description: val('f_desc'),
    yield_: val('f_yield'), ingredients: val('f_ing'), steps: val('f_steps'), base: val('f_base') });
  const val = id_ => document.getElementById(id_).value;
  bindPhotoPicker('ed', a);
  document.getElementById('save').onclick = async () => {
    keep();
    const base = parseInt(a.base, 10);
    if (!base || base < 1) { alert('Base servings is required and must be 1 or more.'); return; }
    try {
      const body = { name: a.name, type: a.type, caption: a.caption, description: a.description, yield: a.yield_,
        ingredients: a.ingredients, steps: a.steps, base_servings: base };
      if (a.staged && a.staged.kind === 'generated') body.local_photo = a.staged.url;
      const j = await api('/api/admin/recipes/' + a.id, { method: 'POST', body: JSON.stringify(body) });
      state.edit = null; state.types = null;
      location.hash = '#/r/' + j.id;
    } catch (e) { alert(e.message); }
  };
}

// ---------------- admin: add recipe (mock transcription) ----------------
function addFlow() {
  if (!isAdmin()) { $app.innerHTML = `<div class="screen"><div class="empty">Only Gary can add recipes.<br><br><button class="btn pri" data-go="#/">Back to recipes</button></div></div>` + nav('home'); return bindCommon(); }
  if (!state.add || !state.add.uncertain) {
    if (!state.add) state.add = { generated: null, staged: null };
    const a = state.add;
    $app.innerHTML = `<div class="screen nonav"><div class="hdr"><button class="ibtn" data-go="#/">${ic.back}</button><h1>Add a recipe</h1></div>
      <div class="notice mock"><b>TEST BUILD.</b> Transcription is a mock: no AI is called and nothing is sent anywhere.</div>
      <div class="form"><div class="lbl">Step 1 · Photograph the recipe</div>
      <label class="btn pri" style="margin-top:6px">Take or choose a photo<input id="file" type="file" accept="image/*" capture="environment" style="display:none"></label>
      <button class="btn sec" id="sample" style="margin:12px 0 0;width:100%">Use sample card (mock)</button>
      ${photoPickerHTML('add0')}
      <p style="margin-top:14px;font-size:15px;font-weight:600;color:var(--cocoa)">Next, the transcription opens on a review screen. You fix any words, then approve to save it as a new recipe. A generated or uploaded dish photo is only saved when you approve.</p></div></div>`;
    bindCommon();
    bindPhotoPicker('add0', state.add);
    const go = async () => {
      const staged = state.add && state.add.staged, generated = state.add && state.add.generated;
      state.add = await api('/api/admin/transcribe', { method: 'POST', body: '{}' });
      state.add.resolved = new Set(); state.add.staged = staged; state.add.generated = generated;
      addFlow();
    };
    document.getElementById('file').onchange = go; document.getElementById('sample').onclick = go; return;
  }
  const open = a.uncertain.length - a.resolved.size;
  $app.innerHTML = `<div class="screen withbar"><div class="hdr"><button class="ibtn" id="cancel">${ic.back}</button><h1>Review &amp; approve</h1></div>
    <div class="notice mock"><b>MOCK.</b> ${esc(a.note)}</div>
    <div class="form"><label class="lbl" for="f_name">Name</label><input class="field" id="f_name" value="${esc(a.name)}">
     <label class="lbl" for="f_type">Type</label><input class="field" id="f_type" value="${esc(a.type)}">
     <label class="lbl" for="f_caption">Caption</label><input class="field" id="f_caption" value="${esc(a.caption)}">
     <label class="lbl" for="f_yield">Yield</label><input class="field" id="f_yield" value="${esc(a.yield_)}">
     <label class="lbl" for="f_base">Base servings (placeholder 4)</label><input class="field" id="f_base" type="number" value="${esc(a.base || 4)}" min="1">
     <label class="lbl" for="f_ing">Ingredients (one per line)</label><textarea class="field" id="f_ing">${esc(a.ingredients)}</textarea>
     <button class="btn ghost" id="check" style="width:100%">Check how these will be read</button><div id="parsed"></div>
     <label class="lbl" for="f_steps">Method (one step per line)</label><textarea class="field" id="f_steps">${esc(a.steps)}</textarea>
     <div class="lbl">Words to double-check (${open} open)</div>
     ${a.uncertain.map((u, k) => `<label class="unc"><input type="checkbox" data-u="${k}" ${a.resolved.has(k) ? 'checked' : ''}><span>“${esc(u.word)}” · ${esc(u.why)}</span></label>`).join('')}
     ${photoPickerHTML('add')}
    </div></div>
    <div class="bar savebar"><button class="btn sec" id="cancel2" style="flex:0 0 110px">Cancel</button>
      <button class="btn ok" id="save">${open ? `Save with ${open} open flag${open > 1 ? 's' : ''}` : 'Approve &amp; save'}</button></div><div class="homebar"></div>`;
  bindCommon();
  const val = id => document.getElementById(id).value;
  const keep = () => Object.assign(a, { name: val('f_name'), type: val('f_type'), caption: val('f_caption'), yield_: val('f_yield'), ingredients: val('f_ing'), steps: val('f_steps'), base: val('f_base') });
  const cancel = () => { state.add = null; location.hash = '#/'; };
  document.getElementById('cancel').onclick = cancel; document.getElementById('cancel2').onclick = cancel;
  $app.querySelectorAll('[data-u]').forEach(c => c.onchange = () => { keep(); c.checked ? a.resolved.add(+c.dataset.u) : a.resolved.delete(+c.dataset.u); addFlow(); });
  document.getElementById('check').onclick = async () => {
    keep(); const rows = await api('/api/admin/parse', { method: 'POST', body: JSON.stringify({ ingredients: a.ingredients }) });
    document.getElementById('parsed').innerHTML = `<div class="parsed">${rows.map(r => `<div><span class="a">${r.amount ?? '—'} ${esc(r.unit)}</span><span>${esc(r.item)}${r.note ? ' <small>(' + esc(r.note) + ')</small>' : ''}${r.flags ? ' <span class="f">⚑ ' + esc(r.flags) + '</span>' : ''}</span></div>`).join('')}</div>`;
  };
  bindPhotoPicker('add', a);
  document.getElementById('save').onclick = async () => {
    keep();
    try {
      const body = { name: a.name, type: a.type, caption: a.caption, yield: a.yield_, ingredients: a.ingredients, steps: a.steps, base_servings: a.base, open_flags: open, mock_source: true };
      if (a.staged && a.staged.kind === 'generated') body.local_photo = a.staged.url;
      const j = await api('/api/admin/recipes', { method: 'POST', body: JSON.stringify(body) });
      state.add = null; state.types = null; location.hash = '#/r/' + j.id;
    } catch (e) { alert(e.message); }
  };
}

function route() {
  const h = location.hash || '#/'; let m;
  if ((m = h.match(/^#\/e\/(GR-\d+)/))) return editFlow(m[1]);
  if ((m = h.match(/^#\/r\/(GR-\d+)/))) return recipe(m[1]);
  if (h.startsWith('#/add')) return addFlow();
  browse();
}
window.addEventListener('hashchange', route); route();
